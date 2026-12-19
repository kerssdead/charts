import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import CachedLayer from '@/render/canvas/CachedLayer'
import { ItemFlag as f } from '@/static/ItemFlag'
import type RenderItem from '@/types/RenderItem'
import type Span from '@/types/Span'

export interface LayerPainter {
    background: (ctx: CanvasRenderingContext2D) => void
    items: (ctx: CanvasRenderingContext2D, start: number, end: number) => void
    band: (ctx: CanvasRenderingContext2D, start: number, end: number) => void
}

export interface DimBand {
    start: number
    end: number
    alpha: number
    canCache: boolean
    isLive: (index: number) => boolean
}

export interface LayerFrame {
    version: number
    ratio: number
    itemCount: number
    changed: Span | null
    band: DimBand | null
}

function getBandRange(items: readonly RenderItem[], canCache: (item: RenderItem) => boolean): Span | null {
    let start = -1
    let end = -1

    for (let index = 0; index < items.length; index++) {
        if (!isBandItem(items[index], canCache)) {
            continue
        }

        if (start < 0) {
            start = index
        }

        end = index
    }

    return end > start ? { start, end } : null
}

function isContinuousBand(
    items: readonly RenderItem[],
    { start, end }: Span,
    canCache: (item: RenderItem) => boolean,
): boolean {
    for (let index = start; index <= end; index++) {
        if (!isBandItem(items[index], canCache)) {
            return false
        }
    }

    return true
}

export function findDimBand(
    items: readonly RenderItem[],
    hoveredGroups: ReadonlySet<string>,
    isCacheable: (item: RenderItem) => boolean = item => item.shape.canBeCached(),
): DimBand | null {
    const range = getBandRange(items, isCacheable)

    if (!range || !isContinuousBand(items, range, isCacheable)) {
        return null
    }

    const { start, end } = range

    let alpha = 1
    let canCache = true

    for (let i = start; i <= end; i++) {
        const item = items[i]

        alpha = Math.min(alpha, item.animation.alpha)
        canCache &&= !item.shape.isHoverVisible()
    }

    const isLive = (index: number) => {
        const item = items[index]

        return item.animation.alpha !== alpha
               || item.shape.isHoverVisible()
               || ((item.hoverGroup !== null) && hoveredGroups.has(item.hoverGroup))
    }

    return {
        start,
        end: end + 1,
        alpha,
        canCache,
        isLive,
    }
}

function isBandItem(item: RenderItem, canCache: (item: RenderItem) => boolean) {
    return (item.hoverGroup !== null)
           && !item.is(f.Monochrome)
           && !item.isInitializing
           && !item.is(f.Removable)
           && !item.animation.isMorphing
           && canCache(item)
           && item.shape.getDependencies().length === 0
}

export default class QueueLayers {
    private readonly below: CachedLayer

    private readonly group: CachedLayer

    private readonly above: CachedLayer

    constructor(factory: CanvasFactory = getCanvasFactory()) {
        this.below = new CachedLayer(factory)
        this.group = new CachedLayer(factory)
        this.above = new CachedLayer(factory)
    }

    draw(ctx: CanvasRenderingContext2D, frame: LayerFrame, painter: LayerPainter): void {
        if (!frame.band) {
            this.drawChanged(ctx, frame, painter)

            return
        }

        this.drawBanded(ctx, frame, frame.band, painter)
    }

    invalidate(): void {
        this.below.invalidate()
        this.group.invalidate()
        this.above.invalidate()
    }

    release(): void {
        this.below.release()
        this.group.release()
        this.above.release()
    }

    setCanvasFactory(factory: CanvasFactory): void {
        this.below.setCanvasFactory(factory)
        this.group.setCanvasFactory(factory)
        this.above.setCanvasFactory(factory)
    }

    private drawChanged(ctx: CanvasRenderingContext2D, frame: LayerFrame, painter: LayerPainter) {
        const liveStart = frame.changed?.start ?? frame.itemCount
        const liveEnd = frame.changed ? frame.changed.end + 1 : frame.itemCount

        this.drawBelow(ctx, liveStart, frame, painter)
        painter.items(ctx, liveStart, liveEnd)
        this.drawAbove(ctx, liveEnd, frame, painter)
    }

    private drawBanded(ctx: CanvasRenderingContext2D, frame: LayerFrame, band: DimBand, painter: LayerPainter) {
        const belowEnd = frame.changed ? Math.min(frame.changed.start, band.start) : band.start
        const aboveStart = frame.changed ? Math.max(frame.changed.end + 1, band.end) : band.end

        this.drawBelow(ctx, belowEnd, frame, painter)

        if (belowEnd < band.start) {
            painter.items(ctx, belowEnd, band.start)
        }

        if (this.drawGroup(ctx, band, frame, painter)) {
            for (let i = band.start; i < band.end; i++) {
                if (band.isLive(i)) {
                    painter.items(ctx, i, i + 1)
                }
            }
        }

        if (band.end < aboveStart) {
            painter.items(ctx, band.end, aboveStart)
        }

        this.drawAbove(ctx, aboveStart, frame, painter)
    }

    private drawGroup(
        ctx: CanvasRenderingContext2D,
        band: DimBand,
        frame: LayerFrame,
        painter: LayerPainter,
    ): boolean {
        const layer = this.group

        if (layer.start !== band.start || layer.end !== band.end) {
            layer.invalidate()
        }

        if (!layer.isReady(frame.version, ctx.canvas) && !band.canCache) {
            painter.items(ctx, band.start, band.end)

            return false
        }

        const { ctx: layerCtx, isReset } = layer.open(frame.version, ctx.canvas, frame.ratio)

        if (isReset) {
            painter.band(layerCtx, band.start, band.end)
            layer.start = band.start
            layer.end = band.end
        }

        layer.drawTo(ctx, frame.ratio, band.alpha)

        return true
    }

    private drawBelow(ctx: CanvasRenderingContext2D, end: number, frame: LayerFrame, painter: LayerPainter) {
        if (end === 0) {
            painter.background(ctx)

            return
        }

        const layer = this.below

        if (layer.end > end) {
            layer.invalidate()
        }

        const { ctx: layerCtx, isReset } = layer.open(frame.version, ctx.canvas, frame.ratio)

        if (isReset) {
            painter.background(layerCtx)
            layer.end = 0
        }

        if (layer.end < end) {
            painter.items(layerCtx, layer.end, end)
            layer.end = end
        }

        layer.drawTo(ctx, frame.ratio)
    }

    private drawAbove(ctx: CanvasRenderingContext2D, start: number, frame: LayerFrame, painter: LayerPainter) {
        if (start >= frame.itemCount) {
            return
        }

        const layer = this.above

        if (layer.start !== start) {
            layer.invalidate()
        }

        const { ctx: layerCtx, isReset } = layer.open(frame.version, ctx.canvas, frame.ratio)

        if (isReset) {
            painter.items(layerCtx, start, frame.itemCount)
            layer.start = start
        }

        layer.drawTo(ctx, frame.ratio)
    }
}