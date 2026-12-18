import { guard } from '@/helpers/Errors'
import { prefersReducedMotion } from '@/helpers/Motion'
import Rectangle from '@/helpers/Rectangle'
import type Legend from '@/legend/Legend'
import AnimationFrame from '@/renderer/AnimationFrame'
import type Frame from '@/renderer/Frame'
import type InputRouter from '@/renderer/InputRouter'
import type Overlay from '@/renderer/Overlay'
import type Scene from '@/renderer/Scene'
import type { ThemePalette } from '@/Theme'
import type ChartSettings from '@/types/ChartSettings'
import type Panel from '@/types/Panel'
import type RectangleDimensions from '@/types/RectangleDimensions'

interface FrameCallbacks {
    getOverlays: () => Overlay[]
    rebuildForTheme: () => void
    renewCanvas: () => void
    releaseLayers: () => void
    onError: (error: unknown) => void
}

interface PanelState {
    window: RectangleDimensions
    body: RectangleDimensions
}

interface FrameRenderState {
    version: number
    theme: ThemePalette
    window: RectangleDimensions
    screen: RectangleDimensions
    panels: PanelState[]
}

export default class Frames {
    private static readonly SETTLE_DELAY = 2000

    private readonly animationFrame: AnimationFrame

    private isClean = false

    isSuspended = false

    private wasAnimating = false

    private lastRender: FrameRenderState | null = null

    private settleTimer: ReturnType<typeof setTimeout> | null = null

    constructor(
        private readonly scene: Scene,
        private readonly input: InputRouter,
        private readonly callbacks: FrameCallbacks,
    ) {
        this.animationFrame = new AnimationFrame(timestamp => {
            guard(() => {
                this.draw(timestamp)
            }, callbacks.onError)
        })
    }

    request(): void {
        if (!this.isSuspended) {
            this.animationFrame.request()
        }
    }

    cancel(): void {
        this.animationFrame.cancel()
        this.cancelSettle()
    }

    drawNow(): void {
        if (this.isSuspended) {
            return
        }

        this.animationFrame.cancel()
        this.lastRender = null

        this.draw(performance.now())
    }

    drawClean(): void {
        this.isClean = true

        this.animationFrame.cancel()
        this.draw(performance.now())

        this.isClean = false

        this.request()
    }

    suspend(): void {
        this.isSuspended = true

        this.cancel()
    }

    resume(): void {
        this.isSuspended = false

        this.request()
    }

    private syncTheme() {
        if (this.scene.theme.sync()) {
            this.callbacks.rebuildForTheme()
        }
    }

    private shouldDrawInstant(settings: ChartSettings) {
        return settings.staticMode || this.isClean || prefersReducedMotion()
    }

    private draw(timestamp: DOMHighResTimeStamp) {
        const { queue, layout, settings, legend } = this.scene
        const { input } = this

        this.syncTheme()

        const theme = this.scene.theme.getPalette()
        const isInstant = this.shouldDrawInstant(settings)
        const { window, screen } = layout
        const position = this.isClean ? null : input.position
        const movingLegend = legend?.isMoving ? legend : undefined
        const frame = {
            queue,
            window,
            screen,
            mouse: position,
            context: input.pointer.context,
            now: timestamp,
            theme,
            isInstant,
        }

        let isAnimating = this.animateScene(frame, movingLegend)
        isAnimating = this.renderScene(frame, isInstant, isAnimating)
        this.updateSettleState(isAnimating, settings.staticMode)

        this.wasAnimating = isAnimating

        if (isAnimating && !settings.staticMode) {
            this.request()
        }
    }

    private renderScene(
        frame: Frame,
        isInstant: boolean,
        isAnimating: boolean,
    ): boolean {
        if (!this.shouldRender(isInstant, isAnimating, frame.theme)) {
            return isAnimating
        }

        const canReuseLayers = !isInstant && !this.isSceneChanged(frame.theme)
        const renderFrame = this.scene.queue.prepare(frame)

        this.scene.backend.render(renderFrame, canReuseLayers)
        this.scene.queue.completeFrame()
        isAnimating = renderFrame.isAnimating || isAnimating

        this.lastRender = {
            version: this.scene.queue.version,
            theme: frame.theme,
            window: Rectangle.copy(frame.window),
            screen: Rectangle.copy(frame.screen),
            panels: this.getPanelStates(),
        }

        return isAnimating
    }

    private updateSettleState(isAnimating: boolean, isStatic: boolean): void {
        if (isAnimating) {
            this.cancelSettle()
        } else if (this.wasAnimating && !isStatic) {
            this.scheduleSettle()
        }
    }

    private scheduleSettle() {
        this.cancelSettle()

        this.settleTimer = setTimeout(() => {
            this.settleTimer = null

            guard(() => {
                this.callbacks.renewCanvas()
                this.drawNow()
                this.callbacks.releaseLayers()
            }, this.callbacks.onError)
        }, Frames.SETTLE_DELAY)
    }

    private cancelSettle() {
        if ((this.settleTimer === null)) {
            return
        }

        clearTimeout(this.settleTimer)
        this.settleTimer = null
    }

    private animateScene(frame: Frame, movingLegend?: Legend) {
        const { queue, layout, panels } = this.scene
        let isAnimating = queue.animate(frame.mouse, frame.now, frame.isInstant)

        isAnimating = this.updateOverlays(frame) || isAnimating

        if (movingLegend) {
            layout.fit(movingLegend.getAnimatedReservedPaddings(frame.now))
        }

        return panels.animate(frame.now, frame.window) || isAnimating
    }

    private shouldRender(isInstant: boolean, isAnimating: boolean, theme: ThemePalette) {
        return isInstant
               || isAnimating
               || this.wasAnimating
               || this.isSceneChanged(theme)
    }

    private isSceneChanged(theme: ThemePalette) {
        const last = this.lastRender
        const { queue, layout } = this.scene

        return (last?.version !== queue.version)
               || last.theme !== theme
               || !Rectangle.same(last.window, layout.window)
               || !Rectangle.same(last.screen, layout.screen)
               || !Frames.samePanels(last.panels, this.scene.panels.list)
    }

    private getPanelStates(): PanelState[] {
        return this.scene.panels.list.map(panel => ({
            window: Rectangle.copy(panel.window),
            body: Rectangle.copy(panel.body),
        }))
    }

    private static samePanels(states: PanelState[], panels: Panel[]) {
        return states.length === panels.length
               && panels.every((panel, index) => {
                   const state = states[index]

                   return Rectangle.same(state.window, panel.window)
                          && Rectangle.same(state.body, panel.body)
               })
    }

    private updateOverlays(frame: Frame) {
        let isAnimating = false

        for (const overlay of this.callbacks.getOverlays()) {
            isAnimating = overlay.update(frame) || isAnimating
        }

        return isAnimating
    }
}