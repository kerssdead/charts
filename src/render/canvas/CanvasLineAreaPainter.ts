import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { withAlpha } from '@/helpers/Color'
import { traceLinePath } from '@/render/canvas/CanvasLinePath'
import { edgeFadeMask, fadingGradient, GradientCache, offscreenLayer } from '@/render/canvas/CanvasUtilities'
import { CompositeOperation } from '@/static/Enums'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type RenderItemLine from '@/types/RenderItemLine'

const AREA_EDGE_FADE = 12

const AREA_TOP_ALPHA = 0.5

export default class CanvasLineAreaPainter {
    private readonly gradients = new WeakMap<RenderItemLine, GradientCache>()

    constructor(private readonly createCanvas: CanvasFactory) {
    }

    fill(
        ctx: CanvasRenderingContext2D,
        shape: RenderItemLine,
        color: string,
        bounds: Bounds,
        stops: Point[],
        drawnStopCount: number,
        lastPointIndex: number,
        left: number,
        right: number,
    ): void {
        const scale = ctx.getTransform().a
        const area = this.clampBounds(
            ctx,
            { left, top: bounds.top, right, bottom: bounds.bottom },
            scale,
            shape.clip ? shape.canvasClip : undefined,
        )
        const pixelWidth = Math.ceil((area.right - area.left) * scale)
        const pixelHeight = Math.ceil((area.bottom - area.top) * scale)

        if (!(pixelWidth > 0 && pixelHeight > 0)) {
            return
        }

        const layer = offscreenLayer(pixelWidth, pixelHeight, this.createCanvas)

        layer.setTransform(1, 0, 0, 1, 0, 0)
        layer.clearRect(0, 0, pixelWidth, pixelHeight)
        layer.setTransform(scale, 0, 0, scale, -area.left * scale, -area.top * scale)
        layer.beginPath()
        traceLinePath(layer, shape.pathTracer, stops, drawnStopCount, 0, lastPointIndex)
        layer.lineTo(right, shape.area.canvasBaseline)
        layer.lineTo(left, shape.area.canvasBaseline)
        layer.closePath()

        layer.fillStyle = this.getGradient(shape).get(
            layer,
            withAlpha(color, AREA_TOP_ALPHA),
            area.top,
            area.bottom,
        )
        layer.fill()

        layer.globalCompositeOperation = CompositeOperation.DestinationIn
        layer.fillStyle = edgeFadeMask(layer, left, right, AREA_EDGE_FADE)
        layer.fillRect(area.left, area.top, area.right - area.left, area.bottom - area.top)
        layer.globalCompositeOperation = CompositeOperation.SourceOver

        ctx.drawImage(
            layer.canvas,
            0,
            0,
            pixelWidth,
            pixelHeight,
            area.left,
            area.top,
            pixelWidth / scale,
            pixelHeight / scale,
        )
    }

    private clampBounds(
        ctx: CanvasRenderingContext2D,
        bounds: Bounds,
        scale: number,
        clip?: RectangleDimensions,
    ): Bounds {
        let result = bounds

        if (scale > 0) {
            result = this.intersect(result, {
                left: 0,
                top: 0,
                right: ctx.canvas.width / scale,
                bottom: ctx.canvas.height / scale,
            })
        }

        if (clip) {
            result = this.intersect(result, {
                left: clip.x,
                top: clip.y,
                right: clip.x + clip.width,
                bottom: clip.y + clip.height,
            })
        }

        return result
    }

    private intersect(a: Bounds, b: Bounds): Bounds {
        return {
            left: Math.max(a.left, b.left),
            top: Math.max(a.top, b.top),
            right: Math.min(a.right, b.right),
            bottom: Math.min(a.bottom, b.bottom),
        }
    }

    private getGradient(shape: RenderItemLine): GradientCache {
        let gradient = this.gradients.get(shape)

        if (!gradient) {
            gradient = new GradientCache(fadingGradient)
            this.gradients.set(shape, gradient)
        }

        return gradient
    }
}