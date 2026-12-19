import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory, getContext } from '@/helpers/CanvasFactory'
import { ImageResources } from '@/helpers/Images'
import CanvasCellsPainter from '@/render/canvas/CanvasCellsPainter'
import CanvasFieldPainter from '@/render/canvas/CanvasFieldPainter'
import CanvasItemPainters from '@/render/canvas/CanvasItemPainters'
import { releaseOffscreenLayer, renewBuffers } from '@/render/canvas/CanvasUtilities'
import type { LayerPainter } from '@/render/canvas/QueueLayers'
import QueueLayers, { findDimBand } from '@/render/canvas/QueueLayers'
import { clipItemTo, drawItem } from '@/render/canvas/RenderItemDrawing'
import type RenderingBackend from '@/render/RenderingBackend'
import type { RenderFrame } from '@/render/RenderingBackend'
import type RenderItemBase from '@/types/interfaces/RenderItemBase'
import type RenderItem from '@/types/RenderItem'
import RenderItemCells from '@/types/RenderItemCells'
import RenderItemField from '@/types/RenderItemField'
import RenderItemImage from '@/types/RenderItemImage'

interface ItemRange {
    start: number
    end: number
    alpha?: number
}

export default class CanvasRenderingBackend implements RenderingBackend {
    private readonly canvas: HTMLCanvasElement

    private readonly ctx: CanvasRenderingContext2D

    private readonly layers: QueueLayers

    private createCanvas: CanvasFactory

    private images: ImageResources

    private itemPainters: CanvasItemPainters

    private frame: RenderFrame | null = null

    private isDestroyed = false

    private readonly cellsPainters = new Map<RenderItemCells, CanvasCellsPainter>()

    private readonly fieldsPainters = new Map<RenderItemField, CanvasFieldPainter>()

    private readonly activePainters = new Set<RenderItemBase>()

    private painterVersion = -1

    private readonly canCacheItem = (item: RenderItem) => {
        const shape = item.shape

        return shape instanceof RenderItemImage
            ? this.images.getImage(shape.url, shape.crossOrigin) !== null
            : shape.canBeCached()
    }

    private readonly painter: LayerPainter = {
        background: ctx => {
            const frame = this.frame

            if (frame) {
                ctx.globalAlpha = 1
                ctx.clearRect(0, 0, frame.screenWidth, frame.screenHeight)
            }
        },
        items: (ctx, start, end) => {
            if (this.frame) {
                this.drawItems(ctx, this.frame, { start, end })
            }
        },
        band: (ctx, start, end) => {
            if (this.frame) {
                this.drawItems(ctx, this.frame, { start, end, alpha: 1 })
            }
        },
    }

    private readonly drawShape = (ctx: CanvasRenderingContext2D, item: RenderItem): void => {
        const shape = item.shape

        if (shape instanceof RenderItemCells) {
            let painter = this.cellsPainters.get(shape)

            if (!painter) {
                painter = new CanvasCellsPainter(this.createCanvas)
                this.cellsPainters.set(shape, painter)
            }

            painter.render(ctx, shape, item)

            return
        }

        if (shape instanceof RenderItemField) {
            let painter = this.fieldsPainters.get(shape)

            if (!painter) {
                painter = new CanvasFieldPainter(this.createCanvas)
                this.fieldsPainters.set(shape, painter)
            }

            painter.render(ctx, shape, item)

            return
        }

        this.itemPainters.draw(ctx, item, this.images)
    }

    constructor(
        canvas: HTMLCanvasElement,
        createCanvas = getCanvasFactory(),
        images = new ImageResources(),
    ) {
        this.canvas = canvas
        this.ctx = getContext(canvas)
        this.createCanvas = createCanvas
        this.images = images
        this.layers = new QueueLayers(createCanvas)
        this.itemPainters = new CanvasItemPainters(createCanvas)
    }

    render(frame: RenderFrame, canReuseLayers: boolean): void {
        if (this.isDestroyed) {
            return
        }

        this.frame = frame
        try {
            this.paintFrame(frame, canReuseLayers)
        } finally {
            this.frame = null
        }
    }

    private paintFrame(frame: RenderFrame, canReuseLayers: boolean): void {
        const { ctx } = this
        this.prunePainters(frame)
        ctx.setTransform(frame.ratio, 0, 0, frame.ratio, 0, 0)

        if (canReuseLayers && !frame.isAnimating) {
            this.layers.draw(ctx, {
                version: frame.version,
                ratio: frame.ratio,
                itemCount: frame.items.length,
                changed: frame.changed,
                band: findDimBand(frame.items, frame.hoveredGroups, this.canCacheItem),
            }, this.painter)
        } else {
            this.layers.invalidate()
            this.painter.background(ctx)
            this.painter.items(ctx, 0, frame.items.length)
        }
    }

    setCanvasFactory(createCanvas: CanvasFactory): void {
        if (this.createCanvas === createCanvas) {
            return
        }

        this.releasePainters()
        releaseOffscreenLayer(this.createCanvas)
        this.createCanvas = createCanvas
        this.layers.setCanvasFactory(createCanvas)
        this.itemPainters = new CanvasItemPainters(createCanvas)
        this.painterVersion = -1
    }

    setImageResources(images: ImageResources): void {
        if (this.images === images) {
            return
        }

        this.images = images
        this.layers.invalidate()
    }

    invalidate(): void {
        this.layers.invalidate()
    }

    release(): void {
        this.layers.release()
        releaseOffscreenLayer(this.createCanvas)
    }

    renewBuffers(): void {
        if (!this.isDestroyed) {
            renewBuffers(this.canvas)
        }
    }

    destroy(): void {
        if (this.isDestroyed) {
            return
        }

        this.isDestroyed = true
        this.release()
        this.releasePainters()
    }

    private releasePainters(): void {
        for (const painter of this.cellsPainters.values()) {
            painter.release()
        }

        for (const painter of this.fieldsPainters.values()) {
            painter.release()
        }

        this.cellsPainters.clear()
        this.fieldsPainters.clear()
        this.activePainters.clear()
        this.painterVersion = -1
    }

    private prunePainters(frame: RenderFrame): void {
        if (this.painterVersion === frame.version) {
            return
        }

        this.activePainters.clear()

        for (const item of frame.items) {
            if (item.shape instanceof RenderItemCells || item.shape instanceof RenderItemField) {
                this.activePainters.add(item.shape)
            }
        }

        for (const [shape, painter] of this.cellsPainters) {
            if (!this.activePainters.has(shape)) {
                painter.release()
                this.cellsPainters.delete(shape)
            }
        }

        for (const [shape, painter] of this.fieldsPainters) {
            if (!this.activePainters.has(shape)) {
                painter.release()
                this.fieldsPainters.delete(shape)
            }
        }

        this.painterVersion = frame.version
    }

    private drawItems(
        ctx: CanvasRenderingContext2D,
        frame: RenderFrame,
        { start, end, alpha }: ItemRange,
    ): void {
        for (let index = start; index < end; index++) {
            const item = frame.items[index]

            if (!item.isRenderable) {
                continue
            }

            ctx.globalAlpha = alpha ?? item.animation.alpha

            if (item.renderClip) {
                clipItemTo(ctx, item.renderClip)
            }

            drawItem(ctx, item, { fill: item.fill, stroke: item.stroke ?? item.fill }, this.drawShape)

            if (item.renderClip) {
                ctx.restore()
            }
        }
    }
}