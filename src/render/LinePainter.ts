import type { GradientCache } from '@/helpers/Canvas'
import type { LinePath } from '@/helpers/LineArea'
import type LineArea from '@/helpers/LineArea'
import type LineMarkers from '@/helpers/LineMarkers'
import type LinePathTracer from '@/helpers/LinePathTracer'
import { strokeLinePath } from '@/helpers/LineStroke'
import { FULL_ANGLE } from '@/static/constants/Index'
import { LineJoin } from '@/static/Enums'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type RenderItem from '@/types/RenderItem'

const POINT_MIN_RADIUS = 2

export interface LinePaintState {
    width: number
    dash: number[]
    isGradient: boolean
    gradient: GradientCache
    drawCanvas: Point[]
    canvas: Point[]
    pathTracer: LinePathTracer
    clip?: RectangleDimensions
    area: LineArea
    markers: LineMarkers
}

export function renderLine(
    ctx: CanvasRenderingContext2D,
    item: RenderItem,
    bounds: Bounds,
    state: LinePaintState,
): void {
    const progress = item.animation.init
    const fill = item.fill

    applyStyle(ctx, state, fill, item.gradientBounds)

    const { drawCanvas, pathTracer } = state

    if (drawCanvas.length === 0) {
        return
    }

    const drawnStopCount = progress < 1 ? pathTracer.placeProgress(drawCanvas, progress) : drawCanvas.length
    const hasPartialStop = drawnStopCount < drawCanvas.length

    if (renderSingleStop(ctx, drawCanvas, {
        drawnStopCount,
        hasPartialStop,
        width: state.width,
    })) {
        return
    }

    const path: LinePath = {
        left: drawCanvas[0].x,
        right: (hasPartialStop ? pathTracer.partialStop : drawCanvas[drawnStopCount - 1]).x,
        lastPointIndex: hasPartialStop ? drawnStopCount : drawnStopCount - 1,
        clip: state.clip,
        trace: target => {
            pathTracer.trace(target, drawCanvas, drawnStopCount, hasPartialStop)
        },
        traceSlice: (target, slice) => {
            pathTracer.traceSlice(target, drawCanvas, drawnStopCount, slice)
        },
    }

    if ((state.area.baseline === null)) {
        strokeLinePath(ctx, path)
    } else {
        renderArea(ctx, { area: state.area, fill, bounds, path })
    }

    if (progress >= 1) {
        state.markers.render(ctx, state.canvas, state.width)
    }
}

export function clipToBox(ctx: CanvasRenderingContext2D, { x, y, width, height }: RectangleDimensions): void {
    ctx.rect(x, y, width, height)
    ctx.clip()
    ctx.beginPath()
}

function renderSingleStop(
    ctx: CanvasRenderingContext2D,
    drawCanvas: Point[],
    { drawnStopCount, hasPartialStop, width }: {
        drawnStopCount: number
        hasPartialStop: boolean
        width: number
    },
): boolean {
    if (drawnStopCount !== 1 || hasPartialStop) {
        return false
    }

    ctx.arc(drawCanvas[0].x, drawCanvas[0].y, Math.max(width, POINT_MIN_RADIUS), 0, FULL_ANGLE)
    ctx.fill()

    return true
}

function applyStyle(
    ctx: CanvasRenderingContext2D,
    state: LinePaintState,
    fill: string | undefined,
    gradientBounds: { top: number, bottom: number },
): void {
    ctx.lineWidth = state.width
    ctx.lineJoin = LineJoin.Round
    ctx.setLineDash(state.dash)

    if (state.isGradient && fill && gradientBounds.bottom > gradientBounds.top) {
        ctx.fillStyle = ctx.strokeStyle = state.gradient.get(
            ctx,
            fill,
            gradientBounds.top,
            gradientBounds.bottom,
        )
    }
}

function renderArea(
    ctx: CanvasRenderingContext2D,
    { area, fill, bounds, path }: {
        area: LineArea
        fill: string | undefined
        bounds: Bounds
        path: LinePath
    },
): void {
    if (fill) {
        area.fill(ctx, fill, bounds, path)
    }

    ctx.save()
    area.clip(ctx, bounds, path)
    strokeLinePath(ctx, path)
    ctx.restore()
}