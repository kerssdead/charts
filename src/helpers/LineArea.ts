import { edgeFadeMask, fadingGradient, GradientCache, offscreenLayer } from '@/helpers/Canvas'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import { withAlpha } from '@/helpers/Color'
import { lerp } from '@/helpers/Geometry'
import { CompositeOperation } from '@/static/Enums'
import type CanvasWindow from '@/types/CanvasWindow'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type Span from '@/types/Span'

const AREA_EDGE_FADE = 12

const AREA_TOP_ALPHA = 0.5

const intersect = (a: Bounds, b: Bounds): Bounds => ({
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
})

export interface LinePath {
    left: number
    right: number
    lastPointIndex: number
    clip?: RectangleDimensions
    trace: (ctx: CanvasRenderingContext2D) => void
    traceSlice: (ctx: CanvasRenderingContext2D, slice: Span) => void
}

export default class LineArea {
    baseline: number | null = null

    canvasBaseline = 0

    private fromBaseline: number | null = null

    private readonly gradient = new GradientCache(fadingGradient)

    constructor(private readonly createCanvas: CanvasFactory = getCanvasFactory()) {
    }

    current(morph = 1): number | null {
        if ((this.baseline === null) || (this.fromBaseline === null) || morph >= 1) {
            return this.baseline
        }

        return lerp(this.fromBaseline, this.baseline, morph)
    }

    morphFrom(previous: LineArea, morph: number): void {
        this.fromBaseline = previous.current(morph)
    }

    adjust(window: CanvasWindow, morph: number): void {
        const baseline = this.current(morph)

        if ((baseline !== null)) {
            this.canvasBaseline = window.mapY(baseline)
        }
    }

    fill(ctx: CanvasRenderingContext2D, color: string, { top, bottom }: Bounds, path: LinePath): void {
        const { left, right, trace, clip } = path
        const scale = ctx.getTransform().a
        const area = LineArea.clampBounds(ctx, { left, top, right, bottom }, scale, clip)
        const pixelWidth = Math.ceil((area.right - area.left) * scale)
        const pixelHeight = Math.ceil((area.bottom - area.top) * scale)

        if (!(pixelWidth > 0 && pixelHeight > 0)) {
            return
        }

        const layer = this.createLayer({
            color,
            area,
            pixelWidth,
            pixelHeight,
            scale,
            left,
            right,
            trace,
        })

        ctx.drawImage(layer.canvas, 0, 0, pixelWidth, pixelHeight,
            area.left, area.top, pixelWidth / scale, pixelHeight / scale)
    }

    private createLayer(
        { color, area, pixelWidth, pixelHeight, scale, left, right, trace }: {
            color: string
            area: Bounds
            pixelWidth: number
            pixelHeight: number
            scale: number
            left: number
            right: number
            trace: LinePath['trace']
        },
    ): CanvasRenderingContext2D {
        const layer = offscreenLayer(pixelWidth, pixelHeight, this.createCanvas)

        layer.setTransform(1, 0, 0, 1, 0, 0)
        layer.clearRect(0, 0, pixelWidth, pixelHeight)
        layer.setTransform(scale, 0, 0, scale, -area.left * scale, -area.top * scale)

        layer.beginPath()
        trace(layer)
        layer.lineTo(right, this.canvasBaseline)
        layer.lineTo(left, this.canvasBaseline)
        layer.closePath()

        layer.fillStyle = this.gradient.get(layer, withAlpha(color, AREA_TOP_ALPHA), area.top, area.bottom)
        layer.fill()

        layer.globalCompositeOperation = CompositeOperation.DestinationIn
        layer.fillStyle = edgeFadeMask(layer, left, right, AREA_EDGE_FADE)
        layer.fillRect(area.left, area.top, area.right - area.left, area.bottom - area.top)
        layer.globalCompositeOperation = CompositeOperation.SourceOver

        return layer
    }

    clip(ctx: CanvasRenderingContext2D, { top, bottom }: Bounds, { left, right }: LinePath): void {
        ctx.rect(left, top, right - left, bottom - top)
        ctx.clip()

        ctx.beginPath()
    }

    private static clampBounds(
        ctx: CanvasRenderingContext2D,
        bounds: Bounds,
        scale: number,
        clip?: RectangleDimensions,
    ) {
        let result = bounds

        if (scale > 0) {
            result = intersect(result, {
                left: 0,
                top: 0,
                right: ctx.canvas.width / scale,
                bottom: ctx.canvas.height / scale,
            })
        }

        if (clip) {
            result = intersect(result, {
                left: clip.x,
                top: clip.y,
                right: clip.x + clip.width,
                bottom: clip.y + clip.height,
            })
        }

        return result
    }
}