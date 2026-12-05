import ChartSettings from '@/types/ChartSettings'
import ChartOptions from '@/types/ChartOptions'
import Theme, { ColorTheme } from '@/Theme'
import Renderer from '@/renderer/Renderer'
import Debug from '@/helpers/Debug'
import { setFontFamily } from '@/static/Typography'
import { clearTextWidths } from '@/helpers/Text'
import { setLocalization } from '@/static/Localization'
import { normalize } from '@/charts/Settings'
import TableHint from '@/ui/TableHint'
import { isMenuEnabled } from '@/renderer/ChartMenu'
import { getAccessibleName } from '@/charts/AccessibleName'
import ViewState from '@/charts/ViewState'
import ChartFailure from '@/ui/ChartFailure'
import { applyFallbackHostSize, applyHostSize } from '@/helpers/HostSize'
import CanvasHost from '@/renderer/CanvasHost'
import HeadlessHost, { ChartHost } from '@/renderer/HeadlessHost'
import { isCanvasLike } from '@/helpers/Canvas'
import { hasPendingImages, waitForPendingImages } from '@/helpers/Images'
import { Attribute, FontEvents } from '@/static/Enums'
import { onReducedMotionChange } from '@/helpers/Motion'
import RendererTheme from '@/renderer/RendererTheme'

export default class Chart {
    private isDestroyed = false

    private isSuspended = false

    private suspendedTheme: ColorTheme = ColorTheme.light

    private readonly theme = new Theme()

    private readonly rendererTheme: RendererTheme = {
        getPalette: () => this.theme.palette,
        sync: () => this.theme.updatePalette(this.settings.isDarkThemeFunction)
    }

    private source!: ChartOptions

    private settings!: ChartSettings

    private readonly failure: ChartFailure

    private readonly element: HTMLElement | null

    private readonly externalCanvas: HTMLCanvasElement | null

    private host!: ChartHost

    private tableHint!: TableHint

    private renderer!: Renderer

    private viewState!: ViewState

    private readonly onThemeChange = () => {
        this.applySettings(this.source)
    }

    private readonly onFontsLoaded = () => {
        if (this.isInactive)
            return

        clearTextWidths()

        this.applySettings(this.source)
    }

    private readonly onMotionPreferenceChange = () => {
        if (this.isInactive)
            return

        this.applySettings(this.source)
    }

    private removeEnvironmentListeners: (() => void) | null = null

    constructor(target: HTMLElement | HTMLCanvasElement | null, settings: ChartOptions) {
        const externalCanvas = settings.canvas ?? (isCanvasLike(target) ? target : null)

        this.element = externalCanvas ? null : (target as HTMLElement | null)
        this.externalCanvas = externalCanvas
        this.failure = new ChartFailure(this.element)

        this.start(settings)
    }

    get isInactive(): boolean {
        return this.isDestroyed || this.failure.isActive
    }

    render() {
        if (this.isInactive)
            return

        this.renderer.render()
    }

    async whenReady(): Promise<void> {
        if (this.isInactive || !hasPendingImages())
            return

        await waitForPendingImages()
        await Promise.resolve()

        if (!this.isInactive)
            this.render()
    }

    destroy() {
        if (this.isDestroyed)
            return

        this.isDestroyed = true

        this.failure.clear()
        this.stop()
    }

    private bindEnvironment() {
        if (this.removeEnvironmentListeners || !this.element || typeof document === 'undefined')
            return

        const fonts = document.fonts
        const stopListeningToMotionPreference = onReducedMotionChange(this.onMotionPreferenceChange)

        fonts?.addEventListener(FontEvents.LoadingDone, this.onFontsLoaded)

        this.removeEnvironmentListeners = () => {
            fonts?.removeEventListener(FontEvents.LoadingDone, this.onFontsLoaded)
            stopListeningToMotionPreference()
        }
    }

    private unbindEnvironment() {
        this.removeEnvironmentListeners?.()
        this.removeEnvironmentListeners = null
    }

    private start(settings: ChartOptions) {
        this.source = settings

        try {
            this.viewState = new ViewState()
            this.normalizeAndApply(settings)

            if (this.externalCanvas)
                return this.startHeadless(this.externalCanvas)

            const element = this.element

            if (!element)
                return

            applyFallbackHostSize(element, this.settings)

            this.host = new CanvasHost(element, {
                onResize: (width, height, ratio) => this.resize(width, height, ratio),
                onDetach: () => this.suspend(),
                onAttach: () => this.resume()
            })

            this.tableHint = new TableHint(element, this.host.canvas)
            this.applyAccessibility()

            this.createRenderer()
            this.bindEnvironment()

            if (!this.host.isAttached)
                this.suspend()
        } catch (error) {
            this.handleError(error)
        }
    }

    private startHeadless(canvas: HTMLCanvasElement) {
        const host = new HeadlessHost(canvas, this.settings)

        this.host = host
        this.createRenderer()
        this.renderer.resize(host.size.width, host.size.height, host.ratio)
    }

    private createRenderer() {
        this.theme.initialize(this.onThemeChange, this.settings.isDarkThemeFunction)

        this.renderer = new Renderer(
            this.host.canvas,
            this.viewState,
            this.rendererTheme,
            error => this.handleError(error)
        )
        this.renderer.apply(this.settings)

        Debug.log(this.source, this.settings, this.host.canvas, this.theme.colorTheme)
    }


    private stop() {
        this.unbindEnvironment()
        this.tableHint?.remove()
        this.host?.destroy()

        this.theme.detach()

        this.renderer?.destroy()
    }

    private guard(action: () => void) {
        if (this.isInactive)
            return

        try {
            action()
        } catch (error) {
            this.handleError(error)
        }
    }

    private handleError(error: unknown) {
        if (this.isInactive)
            return

        try {
            this.stop()
        } catch (stopError) {
            console.error(stopError)
        }

        this.failure.report(error, {
            element: this.element,
            size: this.host?.size ?? { width: 0, height: 0 },
            theme: ColorTheme[this.theme.colorTheme],
            input: this.source,
            settings: this.settings
        }, this.source.onError)
    }

    private recover(settings: ChartOptions) {
        this.failure.clear()

        this.isSuspended = false

        this.start(settings)
    }

    applySettings(settings: ChartOptions) {
        if (this.isDestroyed)
            return

        if (this.failure.isActive)
            this.recover(settings)
        else
            this.guard(() => this.update(settings))
    }

    private update(settings: ChartOptions) {
        this.source = settings

        this.normalizeAndApply(settings)

        if (this.element)
            this.applyAccessibility()

        this.theme.updatePalette(this.settings.isDarkThemeFunction)
        this.renderer.apply(this.settings)

        if (this.host instanceof HeadlessHost) {
            this.host.update(this.settings)
            this.renderer.resize(this.host.size.width, this.host.size.height, this.host.ratio)
        }

        Debug.log(settings, this.settings, this.host.canvas, this.theme.colorTheme)
    }

    private normalizeAndApply(settings: ChartOptions) {
        setLocalization(settings.locale, settings.strings)
        setFontFamily(settings.fontFamily || (this.element && typeof getComputedStyle === 'function'
            ? getComputedStyle(this.element).fontFamily
            : ''))

        this.settings = normalize(settings, this.element ?? undefined)
        this.viewState.apply(this.settings)

        if (this.element) {
            this.bindMenuActions()
            applyHostSize(this.element, this.settings)
        }
    }

    private applyAccessibility() {
        this.applyAccessibleName()
        this.applyTableHint()
        this.applyKeyboardFocus()
    }

    private applyAccessibleName() {
        this.host.canvas.setAttribute(Attribute.AriaLabel, getAccessibleName(this.settings))
    }

    private applyTableHint() {
        this.tableHint.apply(isMenuEnabled(this.settings))
    }

    private applyKeyboardFocus() {
        if (this.settings.disableInteractions)
            this.host.canvas.removeAttribute(Attribute.TabIndex)
        else
            this.host.canvas.setAttribute(Attribute.TabIndex, '0')
    }


    private bindMenuActions() {
        if (!this.settings.contextMenu)
            return

        this.settings.contextMenu = this.settings.contextMenu.map(item => {
            const id = item.id

            if (id === undefined || item.action)
                return item

            return {
                ...item,
                action: data => {
                    this.element?.dispatchEvent(new CustomEvent(id, { detail: data }))
                }
            }
        })
    }


    private resize(width: number, height: number, ratio: number) {
        this.guard(() => {
            this.renderer.resize(width, height, ratio)
            this.renderer.render()
        })
    }

    private suspend() {
        if (this.isSuspended || this.isDestroyed)
            return

        this.isSuspended = true

        this.theme.updatePalette(this.settings.isDarkThemeFunction)
        this.suspendedTheme = this.theme.colorTheme

        this.unbindEnvironment()
        this.theme.detach()
        this.renderer.suspend()
    }

    private resume() {
        if (!this.isSuspended || this.isDestroyed)
            return

        this.isSuspended = false

        this.bindEnvironment()
        this.theme.initialize(this.onThemeChange, this.settings.isDarkThemeFunction)
        this.renderer.resume()

        if (this.theme.colorTheme !== this.suspendedTheme)
            this.onThemeChange()
    }
}