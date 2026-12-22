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
import type { ChartType } from '@/static/Enums'
import Theme, { ColorTheme } from '@/Theme'
import type ChartOptions from '@/types/ChartOptions'
import type { ChartOptionsFor, ChartTypeInput } from '@/types/ChartOptions'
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

    private settings: ChartSettings | undefined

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
        this.errorHandler.guard(() => {
            this.renderer?.themeChanged()
        })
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
        this.rendererTheme = createChartRendererTheme(this.theme, () => this.settings?.isDarkThemeFunction)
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
        const imageResources = this.settings?.imageResources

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
            const normalizedSettings = this.normalizeAndApply(settings)

            if (this.externalCanvas) {
                this.startHeadless(this.externalCanvas, normalizedSettings)

                return
            }

            const element = this.element

            if (!element) {
                return
            }

            applyFallbackHostSize(element, normalizedSettings)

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
            }, normalizedSettings.canvasFactory)

            this.host = host
            this.tableHint = new TableHint(element, host.canvas, normalizedSettings.textContext?.resources)
            this.applyAccessibility()

            this.createRenderer(normalizedSettings)
            this.environment.bind()

            if (!host.isAttached) {
                this.suspend()
            }
        } catch (error) {
            this.errorHandler.handle(error)
        }
    }

    private startHeadless(canvas: HTMLCanvasElement, settings: ChartSettings) {
        const host = new HeadlessHost(canvas, settings)

        this.host = host
        const renderer = this.createRenderer(settings)
        renderer.resize(host.size.width, host.size.height, host.ratio)
    }

    private createRenderer(settings: ChartSettings): Renderer {
        const host = this.host

        if (!host) {
            throw new Error('Chart host is not initialized')
        }

        this.theme.initialize(this.onThemeChange, settings.isDarkThemeFunction)

        const renderer = new Renderer(
            host.canvas,
            this.viewState,
            this.rendererTheme,
            {
                onError: error => {
                    this.errorHandler.handle(error)
                },
                createCanvas: settings.canvasFactory,
            },
        )
        this.renderer = renderer
        renderer.apply(settings)

        Debug.log(this.source, settings, host.canvas, this.theme.colorTheme)

        return renderer
    }

    private stop() {
        this.environment.unbind()
        this.tableHint?.remove()
        this.host?.destroy()

        this.theme.detach()

        this.renderer?.destroy()
        this.settings?.imageResources?.dispose()
    }

    private recover(settings: ChartOptions) {
        this.failure.clear()

        this.isSuspended = false

        this.start(settings)
    }

    applySettings<Type extends ChartTypeInput = ChartType.Plot>(settings: ChartOptionsFor<Type>): void
    applySettings(settings: ChartOptions): void
    applySettings(settings: ChartOptions | ChartOptionsFor<ChartTypeInput>): void {
        if (this.isDestroyed) {
            return
        }

        const chartOptions = settings as ChartOptions

        if (this.failure.isActive) {
            this.recover(chartOptions)
        } else {
            this.errorHandler.guard(() => {
                this.update(chartOptions)
            })
        }
    }

    private update(settings: ChartOptions) {
        this.source = settings

        const normalizedSettings = this.normalizeAndApply(settings)

        const { host, renderer } = this

        if (!host || !renderer) {
            return
        }

        if (this.element) {
            this.applyAccessibility()
        }

        this.theme.updatePalette(normalizedSettings.isDarkThemeFunction)

        if (host instanceof HeadlessHost) {
            host.update(normalizedSettings)
            renderer.apply(normalizedSettings, { ...host.size, ratio: host.ratio })
        } else {
            renderer.apply(normalizedSettings)
        }

        Debug.log(settings, normalizedSettings, host.canvas, this.theme.colorTheme)
    }

    private normalizeAndApply(settings: ChartOptions): ChartSettings {
        const previousImages = this.settings?.imageResources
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
        let nextSettings: ChartSettings

        try {
            nextSettings = normalize(settings, { scope: this.element, textContext, imageResources, canvasFactory })
        } catch (error) {
            imageResources.dispose()

            throw error
        }

        this.settings = nextSettings
        this.viewState.apply(nextSettings)
        previousImages?.dispose()

        if (this.element) {
            bindMenuActions(nextSettings, this.element)
            applyHostSize(this.element, nextSettings)
        }

        return nextSettings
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

        const settings = this.settings

        if (host && tableHint && settings) {
            applyAccessibility(host.canvas, settings, tableHint)
        }
    }

    private resize(width: number, height: number, ratio: number) {
        this.errorHandler.guard(() => {
            const renderer = this.renderer

            if (renderer) {
                renderer.resize(width, height, ratio)
            }
        })
    }

    private suspend() {
        const settings = this.settings

        if (this.isSuspended || this.isDestroyed || !settings) {
            return
        }

        this.isSuspended = true

        this.theme.updatePalette(settings.isDarkThemeFunction)
        this.suspendedTheme = this.theme.colorTheme

        this.environment.unbind()
        this.theme.detach()
        this.renderer?.suspend()
    }

    private resume() {
        const settings = this.settings

        if (!this.isSuspended || this.isDestroyed || !settings) {
            return
        }

        this.isSuspended = false

        this.environment.bind()
        this.theme.initialize(this.onThemeChange, settings.isDarkThemeFunction)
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