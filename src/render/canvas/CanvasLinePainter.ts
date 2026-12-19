import type { CanvasFactory } from '@/helpers/CanvasFactory'
import CanvasLineAreaPainter from '@/render/canvas/CanvasLineAreaPainter'
import { renderLineMarkers, renderSingleStop, strokeLinePath } from '@/render/canvas/CanvasLinePath'
import { GradientCache } from '@/render/canvas/CanvasUtilities'
import { LineJoin } from '@/static/Enums'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import type Point from '@/types/Point'
import type RenderItem from '@/types/RenderItem'
import type RenderItemLine from '@/types/RenderItemLine'

export default class CanvasLinePainter {
    private readonly gradients = new WeakMap<RenderItemLine, GradientCache>()

    private readonly areaPainter: CanvasLineAreaPainter

    constructor(createCanvas: CanvasFactory) {
        this.areaPainter = new CanvasLineAreaPainter(createCanvas)
    }

    render(ctx: CanvasRenderingContext2D, item: RenderItem, shape: RenderItemLine, bounds: Bounds): void {
        const progress = item.animation.init
        const fill = item.fill

        this.applyStyle(ctx, item, shape, fill)

        const stops = shape.drawingStops
        const { pathTracer } = shape

        if (stops.length === 0) {
            return
        }

        const drawnStopCount = progress < 1 ? pathTracer.placeProgress(stops, progress) : stops.length
        const hasPartialStop = drawnStopCount < stops.length

        if (renderSingleStop(ctx, stops, drawnStopCount, hasPartialStop, shape.width)) {
            return
        }

        const lastPointIndex = hasPartialStop ? drawnStopCount : drawnStopCount - 1
        const left = stops[0].x
        const right = hasPartialStop ? pathTracer.partialStop.x : stops[drawnStopCount - 1].x

        if (shape.area.baseline === null) {
            strokeLinePath(ctx, pathTracer, stops, drawnStopCount, lastPointIndex)
        } else {
            this.renderArea(ctx, shape, bounds, stops, drawnStopCount, lastPointIndex, left, right, fill)
        }

        if (progress >= 1) {
            renderLineMarkers(ctx, shape.markers, shape.canvas, shape.width)
        }
    }

    private applyStyle(
        ctx: CanvasRenderingContext2D,
        item: RenderItem,
        shape: RenderItemLine,
        fill: string | undefined,
    ): void {
        ctx.lineWidth = shape.width
        ctx.lineJoin = LineJoin.Round
        ctx.setLineDash(shape.dash)

        if (shape.isGradient && fill && item.gradientBounds.bottom > item.gradientBounds.top) {
            ctx.fillStyle = ctx.strokeStyle = this.getGradient(shape).get(
                ctx,
                fill,
                item.gradientBounds.top,
                item.gradientBounds.bottom,
            )
        }
    }

    private renderArea(
        ctx: CanvasRenderingContext2D,
        shape: RenderItemLine,
        bounds: Bounds,
        stops: Point[],
        drawnStopCount: number,
        lastPointIndex: number,
        left: number,
        right: number,
        fill: string | undefined,
    ): void {
        if (fill) {
            this.areaPainter.fill(ctx, shape, fill, bounds, stops, drawnStopCount, lastPointIndex, left, right)
        }

        ctx.save()
        ctx.rect(left, bounds.top, right - left, bounds.bottom - bounds.top)
        ctx.clip()
        ctx.beginPath()
        strokeLinePath(ctx, shape.pathTracer, stops, drawnStopCount, lastPointIndex)
        ctx.restore()
    }

    private getGradient(shape: RenderItemLine): GradientCache {
        let gradient = this.gradients.get(shape)

        if (!gradient) {
            gradient = new GradientCache()
            this.gradients.set(shape, gradient)
        }

        return gradient
    }
}