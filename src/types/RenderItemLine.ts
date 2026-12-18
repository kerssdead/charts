import { GradientCache } from '@/helpers/Canvas'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import { lerp } from '@/helpers/Geometry'
import LineArea from '@/helpers/LineArea'
import { getLineBounds, mapLineStops } from '@/helpers/LineGeometry'
import LineMarkers from '@/helpers/LineMarkers'
import LinePathTracer from '@/helpers/LinePathTracer'
import { findClosestStop, getVisibleStops, reduceStops } from '@/helpers/LineStops'
import Rectangle from '@/helpers/Rectangle'
import { clipToBox, renderLine } from '@/render/LinePainter'
import { AnimationTiming } from '@/static/constants/Index'
import type CanvasWindow from '@/types/CanvasWindow'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import RenderItemBase from '@/types/interfaces/RenderItemBase'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type RenderItem from '@/types/RenderItem'
import type { Tooltip } from '@/types/Tooltip'
import { resolveTooltip } from '@/types/Tooltip'

const ALPHA_DELTA = 0.5

const HIT_RADIUS = 6

export default class RenderItemLine extends RenderItemBase {
    absolute: Point[] = []

    canvas: Point[] = []

    private drawCanvas: Point[] | null = null

    width = 1

    dash: number[] = []

    pathTracer = new LinePathTracer()

    tooltips: Tooltip[] = []

    isGradient = false

    from: Point[] | null = null

    readonly area: LineArea

    clip: RectangleDimensions | null = null

    private fromClip: RectangleDimensions | null = null

    private readonly canvasClip = Rectangle.empty()

    private isSortedX = true

    private adjustedWindow: RectangleDimensions | null = null

    private cachedBounds: Bounds | null = null

    private isBoundsCached = false

    private readonly gradient = new GradientCache()

    private readonly markers = new LineMarkers()

    constructor(createCanvas: CanvasFactory = getCanvasFactory()) {
        super()
        this.area = new LineArea(createCanvas)
    }

    current(morph = 1): Point[] {
        const from = this.from

        if (!from || morph >= 1 || from.length !== this.absolute.length) {
            return this.absolute.map(stop => ({ x: stop.x, y: stop.y }))
        }

        return this.absolute.map((stop, i) => {
            return {
                x: lerp(from[i].x, stop.x, morph),
                y: lerp(from[i].y, stop.y, morph),
            }
        })
    }

    private currentClip(morph = 1): RectangleDimensions | null {
        if (!this.clip || !this.fromClip || morph >= 1) {
            return this.clip
        }

        return Rectangle.lerp(this.fromClip, this.clip, morph)
    }

    morphFrom(previous: RenderItemBase, morph: number): boolean {
        if (!(previous instanceof RenderItemLine)) {
            return false
        }

        this.from = previous.current(morph)
        this.area.morphFrom(previous.area, morph)
        this.fromClip = previous.currentClip(morph)
        this.invalidateAdjust()

        return true
    }

    enterFromAxis(y: number): boolean {
        this.from = this.absolute.map(stop => ({ x: stop.x, y }))
        this.invalidateAdjust()

        return true
    }

    leaveToAxis(y: number, morph: number): boolean {
        this.from = this.current(morph)
        this.absolute = this.absolute.map(stop => ({ x: stop.x, y }))
        this.invalidateAdjust()

        return true
    }

    adjust(window: CanvasWindow, morph = 1): void {
        if (morph >= 1 && this.isAdjusted(window)) {
            return
        }

        const stops = this.from && morph < 1 ? this.current(morph) : this.absolute
        const mappingStartedAt = performance.now()
        const { canvas, isSortedX } = mapLineStops(window, stops, this.canvas)

        this.canvas = canvas
        this.isSortedX = isSortedX

        const clip = this.currentClip(morph)

        if (clip) {
            window.mapBox(clip, this.canvasClip)
        }

        this.prepareDrawCanvas(window, canvas, morph, mappingStartedAt)

        this.area.adjust(window, morph)

        this.adjustedWindow = morph >= 1 ? Rectangle.copy(window) : null
        this.isBoundsCached = false
    }

    private prepareDrawCanvas(
        window: CanvasWindow,
        canvas: Point[],
        morph: number,
        mappingStartedAt: number,
    ): void {
        const visible = this.isSortedX
            ? getVisibleStops(this.canvas, window, (this.clip !== null), this.canvasClip)
            : null
        const shouldReduce = morph >= 1 && (visible !== null) && canvas.length > visible.width * 4

        if (visible !== null && shouldReduce) {
            console.log(`Map line stops:\t\t${ String(performance.now() - mappingStartedAt) } ms elapsed\n`)

            const reductionStartedAt = performance.now()

            this.drawCanvas = reduceStops(canvas, visible.start, visible.end)

            console.log(`Reduce line stops:\t\t${ String(performance.now() - reductionStartedAt) } ms elapsed\n`)
        } else {
            this.drawCanvas = canvas
        }

        const curveStartedAt = performance.now()

        const drawCanvas = this.drawCanvas

        this.pathTracer.updateCurve(drawCanvas, morph < 1)

        if (shouldReduce) {
            console.log(`Build line curve:\t\t${ String(performance.now() - curveStartedAt) } ms elapsed\n`)
        }
    }

    private isAdjusted(window: CanvasWindow) {
        return (this.adjustedWindow !== null) && Rectangle.same(this.adjustedWindow, window)
    }

    private invalidateAdjust() {
        this.adjustedWindow = null
        this.isBoundsCached = false
    }

    render(ctx: CanvasRenderingContext2D, item: RenderItem): void {
        const bounds = this.getBounds()

        if (!bounds) {
            return
        }

        const isClipped = this.clip

        if (isClipped) {
            ctx.save()
            clipToBox(ctx, this.canvasClip)
        }

        renderLine(ctx, item, bounds, {
            width: this.width,
            dash: this.dash,
            isGradient: this.isGradient,
            gradient: this.gradient,
            drawCanvas: this.drawCanvas ?? this.canvas,
            canvas: this.canvas,
            pathTracer: this.pathTracer,
            clip: isClipped ? this.canvasClip : undefined,
            area: this.area,
            markers: this.markers,
        })

        if (isClipped) {
            ctx.restore()
        }
    }

    getBounds(): Bounds | null {
        if (!this.isBoundsCached) {
            this.cachedBounds = getLineBounds(
                this.canvas,
                this.width / 2,
                (this.area.baseline === null) ? null : this.area.canvasBaseline,
            )
            this.isBoundsCached = true
        }

        return this.cachedBounds
    }

    isMouseOver(point: Point): boolean {
        return this.closestStopAt(point) >= 0
    }

    tooltipAt(point: Point): string | null {
        if (this.tooltips.length !== this.canvas.length) {
            return null
        }

        return resolveTooltip(this.tooltips[this.closestStopAt(point)] ?? null)
    }

    tooltipDistanceAt(point: Point): number | null {
        const index = this.closestStopAt(point)

        if (index < 0) {
            return null
        }

        const stop = this.canvas[index]

        return Math.hypot(point.x - stop.x, point.y - stop.y)
    }

    private closestStopAt(point: Point): number {
        return findClosestStop(
            this.canvas,
            point,
            {
                maxDistance: this.width / 2 + HIT_RADIUS,
                isSortedX: this.isSortedX,
                isClipped: this.clip !== null,
                clip: this.canvasClip,
            },
        )
    }

    animate(item: RenderItem, isBackward: boolean, now: DOMHighResTimeStamp): void {
        if ((item.hoverGroup === null)) {
            return
        }

        item.animation.alpha = 1 - ALPHA_DELTA * item.hoverFactor(isBackward, now, AnimationTiming.hover)
    }

    animateHover(point: Point | null, now: DOMHighResTimeStamp, isInstant = false): boolean {
        const hovered = point ? this.closestStopAt(point) : -1

        return this.markers.animate(hovered, now, isInstant)
    }

    isHoverVisible(): boolean {
        return this.markers.isVisible
    }

}