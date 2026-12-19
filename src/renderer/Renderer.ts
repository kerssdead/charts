import { hasFixedHeader } from '@/charts/ChartDefinitions'
import type ViewState from '@/charts/ViewState'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import { guard } from '@/helpers/Errors'
import { ImageResources } from '@/helpers/Images'
import Legend from '@/legend/Legend'
import CanvasRenderingBackend from '@/render/canvas/CanvasRenderingBackend'
import Queue from '@/render/Queue'
import ChartMenu from '@/renderer/ChartMenu'
import ContextMenuOverlay from '@/renderer/ContextMenuOverlay'
import FocusRing from '@/renderer/FocusRing'
import Frames from '@/renderer/Frames'
import InputRouter from '@/renderer/InputRouter'
import type Overlay from '@/renderer/Overlay'
import type RendererTheme from '@/renderer/RendererTheme'
import ResizeRebuild from '@/renderer/ResizeRebuild'
import Scene from '@/renderer/Scene'
import TooltipOverlay from '@/renderer/TooltipOverlay'
import Transition from '@/renderer/Transition'
import { AnimationTiming } from '@/static/constants/Index'
import { SYSTEM_FONT_FAMILY } from '@/static/Typography'
import type ChartSettings from '@/types/ChartSettings'

interface RendererOptions {
    onError: (error: unknown) => void
    createCanvas?: CanvasFactory
}

export default class Renderer {
    private static readonly RESIZE_REBUILD_DELAY = 150

    private readonly input: InputRouter

    private readonly frames: Frames

    private readonly scene: Scene

    private readonly backend: CanvasRenderingBackend

    private readonly tooltip: TooltipOverlay

    private readonly contextMenu: ContextMenuOverlay

    private readonly focusRing: FocusRing

    private readonly menu: ChartMenu

    private isApplied = false

    private isLaidOut = false

    private isDestroyed = false

    private readonly resizeRebuild: ResizeRebuild

    private removeImageListener: (() => void) | null = null

    private imageResources = new ImageResources()

    constructor(
        canvas: HTMLCanvasElement,
        private readonly viewState: ViewState,
        theme: RendererTheme,
        options: RendererOptions,
    ) {
        const { onError, createCanvas = getCanvasFactory() } = options

        this.backend = new CanvasRenderingBackend(canvas, createCanvas, this.imageResources)
        this.scene = new Scene(new Queue(), this.backend, theme)

        const { queue } = this.scene

        this.tooltip = new TooltipOverlay(canvas)
        this.menu = new ChartMenu(canvas, queue, point => {
            this.input.pointer.openMenu(point)
        }, () => {
            this.frames.drawClean()
        })
        this.contextMenu = new ContextMenuOverlay(canvas, () => {
            this.input.pointer.closeContext()
        }, action => {
            guard(() => {
                action()
            }, onError)
        })
        this.contextMenu.fixedButtons = () => this.menu.getButtons()
        this.input = new InputRouter(canvas, this.scene, {
            openChartMenu: () => this.menu.open(),
            onChange: () => {
                this.render()
            },
            onError,
        })
        this.focusRing = new FocusRing(() => this.input.focusBounds)

        this.frames = new Frames(this.scene, this.input, {
            getOverlays: () => this.overlays,
            rebuildForTheme: this.themeChanged.bind(this),
            renewCanvas: () => {
                this.backend.renewBuffers()
            },
            releaseLayers: () => {
                this.backend.release()
            },
            onError,
        })

        this.resizeRebuild = new ResizeRebuild(Renderer.RESIZE_REBUILD_DELAY, () => {
            const isInitialized = this.isLaidOut && !this.scene.queue.items.some(item => item.isInitializing)

            this.rebuild({ isInitialized })
        })
    }

    private get settings() {
        return this.scene.settings
    }

    apply(settings: ChartSettings, size?: { width: number; height: number; ratio: number }): void {
        if (this.isDestroyed) {
            return
        }

        if (size) {
            this.scene.layout.width = size.width
            this.scene.layout.height = size.height
            this.menu.ratio = size.ratio
            this.scene.queue.ratio = size.ratio
        }

        this.scene.settings = settings
        this.applyResources(settings)

        this.resizeRebuild.cancel()
        this.applyOverlaySettings(settings)

        if (settings.disableInteractions) {
            this.input.pointer.detach()
        } else if (!this.frames.isSuspended) {
            this.input.pointer.attach(this.settings.enableMove)
        }

        if (this.isApplied) {
            this.rebuildAnimated()
        } else {
            this.rebuild({ isInitialized: false })
        }

        this.isApplied = true
    }

    themeChanged(): void {
        if (this.isDestroyed || !this.isApplied) {
            return
        }

        this.menu.apply(this.settings, value => this.viewState.isDisabled(value), this.scene.theme.getPalette())
        this.rebuildAnimated()
    }

    private applyOverlaySettings(settings: ChartSettings): void {
        this.menu.apply(settings, value => this.viewState.isDisabled(value), this.scene.theme.getPalette())
        this.syncLegend()
        this.contextMenu.menu = settings.contextMenu
        this.contextMenu.fontFamily = settings.textContext?.fontFamily ?? SYSTEM_FONT_FAMILY
        this.tooltip.apply(settings)
    }

    private applyResources(settings: ChartSettings): void {
        this.stopListeningToImages()
        this.backend.setCanvasFactory(settings.canvasFactory ?? getCanvasFactory())
        this.imageResources = settings.imageResources ?? new ImageResources()
        this.backend.setImageResources(this.imageResources)
        this.listenToImages()
    }

    private rebuild({ isInitialized, shouldRender = true }: { isInitialized: boolean; shouldRender?: boolean }) {
        const { queue, layout, panels, theme } = this.scene

        queue.clear()

        for (const overlay of this.overlays) {
            overlay.clear(queue)
        }

        if (layout.hasArea) {
            panels.build({
                settings: this.settings,
                viewState: this.viewState,
                isInitialized,
                onChange: () => {
                    this.rebuildAnimated()
                },
                theme: theme.getPalette(),
            })
            this.input.pointer.setScrollable(panels.canScroll)
        } else {
            panels.clear()
        }

        const didContextChange = this.input.pointer.closeContext(shouldRender)

        if (shouldRender && !didContextChange) {
            this.render()
        }
    }

    private rebuildAnimated() {
        if (this.settings.staticMode) {
            this.rebuild({ isInitialized: true })

            return
        }

        const { queue, panels } = this.scene
        const previous = Transition.snapshot(queue)
        const previousPanels = panels.list

        this.rebuild({ isInitialized: true })

        new Transition(queue, previousPanels, panels.list, AnimationTiming.rebuild).apply(previous)
    }

    resize(width: number, height: number, ratio: number): void {
        if (this.isDestroyed) {
            return
        }

        const { layout } = this.scene

        layout.width = width
        layout.height = height
        this.menu.ratio = ratio
        this.scene.queue.ratio = ratio

        if (!this.isApplied) {
            return
        }

        const isResized = this.updateLayout()

        if (isResized && layout.hasArea) {
            if (this.settings.staticMode) {
                this.rebuild({ isInitialized: this.isLaidOut, shouldRender: false })
            } else if (this.isLaidOut) {
                this.resizeRebuild.schedule()
            } else {
                this.rebuild({ isInitialized: false, shouldRender: false })
            }
        }

        this.isLaidOut ||= layout.hasArea

        this.frames.drawNow()
    }

    destroy(): void {
        if (this.isDestroyed) {
            return
        }

        this.isDestroyed = true

        const { queue, panels, layout } = this.scene

        this.resizeRebuild.cancel()

        this.input.pointer.detach()
        this.stopListeningToImages()

        this.removeLegend()
        this.menu.remove()

        this.tooltip.reset(queue)
        this.contextMenu.clear(queue)
        this.focusRing.clear(queue)
        queue.clear()
        this.backend.destroy()

        this.frames.cancel()

        panels.clear()
        layout.reset()
        this.isApplied = false
        this.isLaidOut = false
    }

    suspend(): void {
        if (this.isDestroyed) {
            return
        }

        const { queue } = this.scene

        this.frames.suspend()
        this.resizeRebuild.pause()

        this.input.pointer.detach()
        this.stopListeningToImages()
        this.tooltip.clear(queue)
        this.contextMenu.clear(queue)
        this.focusRing.clear(queue)
    }

    resume(): void {
        if (this.isDestroyed) {
            return
        }

        if (!this.settings.disableInteractions) {
            this.input.pointer.attach(this.settings.enableMove)
        }

        this.listenToImages()

        this.frames.resume()

        this.resizeRebuild.resume()
    }

    private listenToImages() {
        const resources = this.imageResources

        this.removeImageListener = resources.onImageLoad(() => {
            this.render()
        })
    }

    private stopListeningToImages() {
        this.removeImageListener?.()
        this.removeImageListener = null
    }

    private syncLegend() {
        if (!this.settings.enableLegend) {
            this.removeLegend()
        } else if (this.scene.legend) {
            this.scene.legend.applySettings(this.settings)
        } else {
            this.scene.legend = new Legend(this.settings, this.viewState, () => {
                this.rebuildAnimated()
            })
        }

        this.updateLayout()
    }

    private removeLegend() {
        this.scene.legend?.destroy(this.scene.queue)
        this.scene.legend = undefined
    }

    render(): void {
        if (this.isDestroyed) {
            return
        }

        if (this.settings.staticMode) {
            this.frames.drawNow()
        } else {
            this.frames.request()
        }
    }

    private get overlays(): Overlay[] {
        return [this.tooltip, this.contextMenu, this.scene.legend, this.menu.button, this.focusRing]
            .filter(overlay => overlay !== undefined)
    }

    private updateLayout() {
        const shouldReserveMenuRow = this.settings.charts.some(hasFixedHeader)

        return this.scene.layout.update({
            title: this.settings.title,
            legend: this.scene.legend,
            menu: this.menu.button,
            reserveMenuRow: shouldReserveMenuRow,
            textContext: this.settings.textContext,
        })
    }
}