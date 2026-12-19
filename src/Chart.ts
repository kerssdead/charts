import { applyAccessibility } from '@/ChartAccessibility'
import ChartEnvironment from '@/ChartEnvironment'
import ChartErrorHandler from '@/ChartErrorHandler'
import { bindMenuActions } from '@/ChartMenuActions'
import { createChartRendererTheme } from '@/ChartRendererTheme'
import { normalize } from '@/charts/Settings'
import ViewState from '@/charts/ViewState'
import { isCanvasLike } from '@/helpers/Canvas'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { createDefaultCanvas } from '@/helpers/CanvasFactory'
import Debug from '@/helpers/Debug'
import { applyFallbackHostSize, applyHostSize } from '@/helpers/HostSize'
import { ImageResources } from '@/helpers/Images'
import { CanvasTextMeasurer } from '@/helpers/TextContext'
import TextContext from '@/helpers/TextContext'
import CanvasHost from '@/renderer/CanvasHost'
import type { ChartHost } from '@/renderer/HeadlessHost'
import HeadlessHost from '@/renderer/HeadlessHost'
import Renderer from '@/renderer/Renderer'
import type RendererTheme from '@/renderer/RendererTheme'
import Theme, { ColorTheme } from '@/Theme'
import type ChartOptions from '@/types/ChartOptions'
import type ChartSettings from '@/types/ChartSettings'
import ChartFailure from '@/ui/ChartFailure'
import TableHint from '@/ui/TableHint'

export default class Chart {
    private isDestroyed = false

    private isSuspended = false

    private suspendedTheme: ColorTheme = ColorTheme.light

    private readonly theme = new Theme()

    private readonly rendererTheme: RendererTheme

    private source!: ChartOptions

    private settings!: ChartSettings

    private readonly failure: ChartFailure

    private readonly environment: ChartEnvironment

    private readonly errorHandler: ChartErrorHandler

    private readonly element: HTMLElement | null

    private readonly externalCanvas: HTMLCanvasElement | null

    private host: ChartHost | null = null

    private tableHint: TableHint | null = null

    private renderer: Renderer | null = null

    private canvasFactorySource: ChartOptions['createCanvas'] | undefined

    private canvasFactory: CanvasFactory | null = null

    private hasCanvasFactorySource = false

    private viewState!: ViewState

    private readonly onThemeChange = () => {
        this.applySettings(this.source)
    }

    constructor(target: HTMLElement | HTMLCanvasElement | null, settings: ChartOptions) {
        const externalCanvas = settings.canvas ?? (isCanvasLike(target) ? target : null)

        this.element = externalCanvas ? null : (target)
        this.externalCanvas = externalCanvas
        this.failure = new ChartFailure(this.element)
        this.errorHandler = new ChartErrorHandler(
            {
                isInactive: () => this.isInactive,
                stop: () => {
                    this.stop()
                },
                failure: this.failure,
                getDetails: () => ({
                    element: this.element,
                    size: this.host?.size ?? { width: 0, height: 0 },
                    theme: ColorTheme[this.theme.colorTheme],
                    input: this.source,
                    settings: this.settings,
                }),
                getOnError: () => this.source.onError,
            },
        )
        this.rendererTheme = createChartRendererTheme(this.theme, () => this.settings.isDarkThemeFunction)
        this.environment = new ChartEnvironment(this.element, () => {
            if (this.isInactive) {
                return
            }

            this.applySettings(this.source)
        }, () => {
            if (!this.isInactive) {
                this.applySettings(this.source)
            }
        })

        this.start(settings)
    }

    get isInactive(): boolean {
        return this.isDestroyed || this.failure.isActive
    }

    render(): void {
        const renderer = this.renderer

        if (this.isInactive || !renderer) {
            return
        }

        renderer.render()
    }

    async whenReady(): Promise<void> {
        const imageResources = this.settings.imageResources

        if (this.isInactive || !imageResources?.hasPendingImages()) {
            return
        }

        await imageResources.waitForPendingImages()
        await Promise.resolve()

        this.renderWhenActive()
    }

    destroy(): void {
        if (this.isDestroyed) {
            return
        }

        this.isDestroyed = true

        this.failure.clear()
        this.stop()
    }

    private start(settings: ChartOptions) {
        this.source = settings

        try {
            this.viewState = new ViewState()
            this.normalizeAndApply(settings)

            if (this.externalCanvas) {
                this.startHeadless(this.externalCanvas)

                return
            }

            const element = this.element

            if (!element) {
                return
            }

            applyFallbackHostSize(element, this.settings)

            const host = new CanvasHost(element, {
                onResize: (width, height, ratio) => {
                    this.resize(width, height, ratio)
                },
                onDetach: () => {
                    this.suspend()
                },
                onAttach: () => {
                    this.resume()
                },
            }, this.settings.canvasFactory)

            this.host = host
            this.tableHint = new TableHint(element, host.canvas, this.settings.textContext?.resources)
            this.applyAccessibility()

            this.createRenderer()
            this.environment.bind()

            if (!host.isAttached) {
                this.suspend()
            }
        } catch (error) {
            this.errorHandler.handle(error)
        }
    }

    private startHeadless(canvas: HTMLCanvasElement) {
        const host = new HeadlessHost(canvas, this.settings)

        this.host = host
        const renderer = this.createRenderer()
        renderer.resize(host.size.width, host.size.height, host.ratio)
    }

    private createRenderer(): Renderer {
        const host = this.host

        if (!host) {
            throw new Error('Chart host is not initialized')
        }

        this.theme.initialize(this.onThemeChange, this.settings.isDarkThemeFunction)

        const renderer = new Renderer(
            host.canvas,
            this.viewState,
            this.rendererTheme,
            {
                onError: error => {
                    this.errorHandler.handle(error)
                },
                createCanvas: this.settings.canvasFactory,
            },
        )
        this.renderer = renderer
        renderer.apply(this.settings)

        Debug.log(this.source, this.settings, host.canvas, this.theme.colorTheme)

        return renderer
    }

    private stop() {
        this.environment.unbind()
        this.tableHint?.remove()
        this.host?.destroy()

        this.theme.detach()

        this.renderer?.destroy()
        this.settings.imageResources.dispose()
    }

    private recover(settings: ChartOptions) {
        this.failure.clear()

        this.isSuspended = false

        this.start(settings)
    }

    applySettings(settings: ChartOptions): void {
        if (this.isDestroyed) {
            return
        }

        if (this.failure.isActive) {
            this.recover(settings)
        } else {
            this.errorHandler.guard(() => {
                this.update(settings)
            })
        }
    }

    private update(settings: ChartOptions) {
        this.source = settings

        this.normalizeAndApply(settings)

        const { host, renderer } = this

        if (!host || !renderer) {
            return
        }

        if (this.element) {
            this.applyAccessibility()
        }

        this.theme.updatePalette(this.settings.isDarkThemeFunction)
        renderer.apply(this.settings)

        if (host instanceof HeadlessHost) {
            host.update(this.settings)
            renderer.resize(host.size.width, host.size.height, host.ratio)
        }

        Debug.log(settings, this.settings, host.canvas, this.theme.colorTheme)
    }

    private normalizeAndApply(settings: ChartOptions) {
        const previousImages = this.settings.imageResources
        const canvasFactory = this.getCanvasFactory(settings.createCanvas)
        let fontFamily = settings.fontFamily

        if (!fontFamily && this.element && typeof getComputedStyle === 'function') {
            fontFamily = getComputedStyle(this.element).fontFamily
        }

        const textContext = new TextContext(
            settings.locale,
            settings.strings,
            fontFamily,
            new CanvasTextMeasurer(canvasFactory),
        )

        this.failure.setTextResources(textContext.resources)
        const imageResources = new ImageResources(settings.loadImage ?? null)

        this.settings = normalize(settings, { scope: this.element, textContext, imageResources, canvasFactory })
        this.viewState.apply(this.settings)
        previousImages?.dispose()

        if (this.element) {
            bindMenuActions(this.settings, this.element)
            applyHostSize(this.element, this.settings)
        }
    }

    private getCanvasFactory(source: ChartOptions['createCanvas']): CanvasFactory {
        if (!this.hasCanvasFactorySource || this.canvasFactorySource !== source) {
            this.canvasFactorySource = source
            this.hasCanvasFactorySource = true
            this.canvasFactory = source
                ? (width, height) => source(width, height)
                : (width, height) => createDefaultCanvas(width, height)
        }

        return this.canvasFactory ?? createDefaultCanvas
    }

    private applyAccessibility() {
        const host = this.host
        const tableHint = this.tableHint

        if (host && tableHint) {
            applyAccessibility(host.canvas, this.settings, tableHint)
        }
    }

    private resize(width: number, height: number, ratio: number) {
        this.errorHandler.guard(() => {
            const renderer = this.renderer

            if (renderer) {
                renderer.resize(width, height, ratio)
                renderer.render()
            }
        })
    }

    private suspend() {
        if (this.isSuspended || this.isDestroyed) {
            return
        }

        this.isSuspended = true

        this.theme.updatePalette(this.settings.isDarkThemeFunction)
        this.suspendedTheme = this.theme.colorTheme

        this.environment.unbind()
        this.theme.detach()
        this.renderer?.suspend()
    }

    private resume() {
        if (!this.isSuspended || this.isDestroyed) {
            return
        }

        this.isSuspended = false

        this.environment.bind()
        this.theme.initialize(this.onThemeChange, this.settings.isDarkThemeFunction)
        this.renderer?.resume()

        if (this.theme.colorTheme !== this.suspendedTheme) {
            this.onThemeChange()
        }
    }

    private renderWhenActive(): void {
        if (!this.isInactive) {
            this.render()
        }
    }
}