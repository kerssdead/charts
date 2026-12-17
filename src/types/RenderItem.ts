import AnimationData from '@/animation/AnimationData'
import { boundsInside, boundsOverlap } from '@/helpers/Bounds'
import { grayScale } from '@/helpers/Color'
import Rectangle from '@/helpers/Rectangle'
import { clipItemTo, drawItem, getScreenArea } from '@/render/RenderItemDrawing'
import { AnimationTiming } from '@/static/constants/Index'
import { MorphFade } from '@/static/Enums'
import { ItemFlag as f } from '@/static/ItemFlag'
import type { ThemePalette } from '@/Theme'
import { LIGHT_THEME } from '@/Theme'
import type CanvasWindow from '@/types/CanvasWindow'
import HoverProgress from '@/types/HoverProgress'
import type RenderItemBase from '@/types/interfaces/RenderItemBase'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import type ItemData from '@/types/ItemData'
import type Panel from '@/types/Panel'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type RenderFrame from '@/types/RenderFrame'
import type { Tooltip } from '@/types/Tooltip'
import { resolveTooltip } from '@/types/Tooltip'

export default class RenderItem {
    gradientBounds: { top: number; bottom: number } = { top: 0, bottom: 0 }

    key: string | null = null

    axisValue: number | null = null

    isInstant = false

    hoverGroup: string | null = null

    panel: Panel | null = null

    color?: string

    stroke?: string

    tooltipTemplate?: Tooltip

    data: ItemData | null = null

    layer = 0

    onClick?: () => void

    focusOrder: number | null = null

    animation: AnimationData = new AnimationData()

    private flags: number = f.Fading

    private palette: ThemePalette = LIGHT_THEME

    private readonly hover = new HoverProgress()

    private hoverChanged = false

    constructor(readonly shape: RenderItemBase) {
    }

    get isInitializing(): boolean {
        return this.animation.isInitializing
    }

    get fill(): string | undefined {
        const color = this.color ?? this.shape.defaultColor(this.palette)

        return color && grayScale(color, this.animation.grayscale)
    }

    is(flag: f): boolean {
        return (this.flags & flag) !== 0
    }

    set(flag: f, value: boolean): void {
        this.flags = value ? this.flags | flag : this.flags & ~flag
    }

    setGhost(isGhost: boolean): void {
        this.set(f.Ghost, isGhost)

        if (isGhost) {
            this.set(f.Interactive, false)
            this.set(f.ContextMenu, false)
            this.tooltipTemplate = ''
        }
    }

    render(ctx: CanvasRenderingContext2D, { window, screen, now, theme }: RenderFrame): void {
        this.gradientBounds = { top: 0, bottom: screen.height }

        if (!this.animateFrame(now)) {
            return
        }

        const clip = this.scrollPanel?.clip
        const bounds = this.adjustShape(window, screen)

        if (!this.isVisible(bounds, clip, screen)) {
            return
        }

        const isClipped = this.isClipped(bounds, clip)

        if (isClipped && clip) {
            clipItemTo(ctx, clip)
        }

        this.palette = theme
        drawItem(ctx, { fill: this.fill, stroke: this.stroke ?? this.fill, shape: this.shape, item: this })

        if (isClipped) {
            ctx.restore()
        }
    }

    private isVisible(
        bounds: Bounds | null,
        clip: RectangleDimensions | undefined,
        screen: CanvasWindow,
    ): boolean {
        return !bounds || boundsOverlap(bounds, clip ?? getScreenArea(screen))
    }

    private isClipped(bounds: Bounds | null, clip: RectangleDimensions | undefined): boolean {
        return clip !== undefined && !(bounds && boundsInside(bounds, clip))
    }

    private animateFrame(now: DOMHighResTimeStamp) {
        const hasLeft = this.animation.stepInit(now)
        const isRemoved = this.animation.stepMorph(now)

        if (hasLeft || isRemoved) {
            this.set(f.Removable, true)
        }

        if (this.is(f.Ghost) && !this.animation.isMorphing) {
            return false
        }

        this.animation.updateVisibility(this.is(f.Fading))

        return this.animation.init > 0
    }

    private adjustShape(window: CanvasWindow, screen: CanvasWindow) {
        const panel = this.panel,
            viewport = panel
                ? {
                    x: window.baseX + window.baseWidth * panel.rect.x,
                    y: window.baseY + window.baseHeight * panel.rect.y,
                    width: window.baseWidth * panel.rect.width,
                    height: window.baseHeight * panel.rect.height,
                }
                : { x: screen.x, y: screen.y, width: screen.width, height: screen.height }

        this.shape.adjust(this.scrollPanel?.body ?? panel?.window ?? window, this.animation.morph, viewport)

        return this.shape.getBounds()
    }

    animate(point: Point, now: DOMHighResTimeStamp, hoveredGroups: Set<string>, isInstant = false): boolean {
        if (!this.is(f.Interactive) || this.isInitializing) {
            return false
        }

        this.isInstant = isInstant
        this.hoverChanged = false

        const isOver = this.isOverAt(point, hoveredGroups)
        const isHoverTarget = (this.hoverGroup === null) ? isOver : this.contains(point)
        const isShapeAnimating = this.shape.animateHover(isHoverTarget ? point : null, now, isInstant)

        if (!isOver && this.hover.isIdle) {
            return isShapeAnimating
        }

        return this.animateHoverProgress(isOver, now) || isShapeAnimating || this.hoverChanged
    }

    private animateHoverProgress(isOver: boolean, now: DOMHighResTimeStamp) {
        if (this.is(f.Monochrome)) {
            this.animation.grayscale = this.hoverFactor(!isOver, now, AnimationTiming.hover)
        } else {
            this.shape.animate(this, !isOver, now)
        }

        return this.hover.isAnimating
    }

    private isOverAt(point: Point, hoveredGroups: Set<string>) {
        return (this.hoverGroup === null)
            ? this.contains(point)
            : hoveredGroups.size > 0 && !hoveredGroups.has(this.hoverGroup)
    }

    canHoverGroupAt(point: Point): boolean {
        return (this.hoverGroup !== null) && this.is(f.Interactive) && !this.isInitializing && this.contains(point)
    }

    hasTooltipAt(point: Point): boolean {
        return !this.isInitializing && this.contains(point) && !!this.tooltipAt(point)
    }

    tooltipDistanceAt(point: Point): number | null {
        return this.shape.tooltipDistanceAt(point)
    }

    tooltipAt(point: Point): string | null {
        return this.shape.tooltipAt(point) ?? resolveTooltip(this.tooltipTemplate ?? null)
    }

    dataAt(point: Point): ItemData | null {
        return this.shape.dataAt(point) ?? this.data
    }

    isClickableAt(point: Point, isContextOpen: boolean): boolean {
        return !!this.onClick
               && !this.isInitializing
               && (!isContextOpen || this.is(f.MenuButton))
               && this.contains(point)
    }

    hasContextMenuAt(point: Point): boolean {
        return this.is(f.ContextMenu) && !this.isInitializing && this.contains(point)
    }

    get focusPoint(): Point | null {
        return this.shape.getFocusPoint()
    }

    get focusBounds(): Bounds | null {
        return this.shape.getFocusBounds()
    }

    contains(point: Point): boolean {
        const clip = this.scrollPanel?.clip

        return (!clip || Rectangle.contains(clip, point)) && this.shape.isMouseOver(point)
    }

    private get scrollPanel() {
        return this.is(f.Scrollable) && this.panel?.canScroll ? this.panel : null
    }

    morphFrom(previous: RenderItem, duration: number): void {
        if (!this.shape.morphFrom(previous.shape, previous.animation.morph)) {
            return
        }

        Object.assign(this.hover, previous.hover)

        this.animation.startMorph(this.getMorphFade(previous), duration)
    }

    private getMorphFade(previous: RenderItem) {
        if (previous.is(f.Ghost)) {
            return MorphFade.In
        }

        return this.is(f.Ghost) ? MorphFade.Out : null
    }

    appear(duration: number, mapY?: (y: number) => number): void {
        const length = this.animation.appearDuration || duration

        if (!this.shape.appear(mapY)) {
            this.animation.startInit(length, false)

            return
        }

        this.morphIn(length, this.animation.appearDelay)
    }

    disappear(duration: number, mapY?: (y: number) => number): void {
        if (!this.shape.disappear(this.animation.morph, mapY)) {
            this.animation.startInit(duration, true)

            return
        }

        this.morphOut(duration)
    }

    enterFromAxis(y: number, duration: number): void {
        if (!this.shape.enterFromAxis(y)) {
            this.animation.startInit(duration, false)

            return
        }

        this.morphIn(duration)
    }

    leaveToAxis(y: number, duration: number): void {
        if (!this.shape.leaveToAxis(y, this.animation.morph)) {
            this.animation.startInit(duration, true)

            return
        }

        this.morphOut(duration)
    }

    morphIn(duration: number, delay = 0): void {
        this.animation.startMorph(MorphFade.In, duration, delay)
    }

    morphOut(duration: number): void {
        this.animation.removeAfterMorph = true

        this.animation.startMorph(MorphFade.Out, duration)
    }

    hoverFactor(isBackward: boolean, now: DOMHighResTimeStamp, duration: number): number {
        this.hoverChanged = this.hover.step(!isBackward, now, duration, this.isInstant) || this.hoverChanged

        return this.hover.value
    }
}