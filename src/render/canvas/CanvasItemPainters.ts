import { isFullCircle } from '@/helpers/ArcSector'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import type { ImageResources } from '@/helpers/Images'
import { traceSector } from '@/render/canvas/CanvasArcPath'
import CanvasLinePainter from '@/render/canvas/CanvasLinePainter'
import { clipToBox } from '@/render/canvas/CanvasLinePath'
import { capFadeGradient, clipRoundedRectUnlessBoxInside, GradientCache } from '@/render/canvas/CanvasUtilities'
import { FULL_ANGLE } from '@/static/constants/Index'
import { TextAlignment, TextBaseline, TextDirection } from '@/static/Enums'
import type RenderItemBase from '@/types/interfaces/RenderItemBase'
import type RenderItem from '@/types/RenderItem'
import RenderItemArc from '@/types/RenderItemArc'
import RenderItemImage from '@/types/RenderItemImage'
import RenderItemLeaderLine from '@/types/RenderItemLeaderLine'
import RenderItemLine from '@/types/RenderItemLine'
import RenderItemRectangle from '@/types/RenderItemRectangle'
import RenderItemScrollbar from '@/types/RenderItemScrollbar'
import RenderItemText from '@/types/RenderItemText'

const CLIP_FACTOR = {
    [TextAlignment.Left]: 0,
    [TextAlignment.Center]: .5,
    [TextAlignment.Right]: 1,
}

export default class CanvasItemPainters {
    private readonly linePainter: CanvasLinePainter

    private readonly arcGradients = new WeakMap<RenderItemArc, GradientCache>()

    private readonly rectangleGradients = new WeakMap<RenderItemRectangle, GradientCache>()

    constructor(createCanvas: CanvasFactory = getCanvasFactory()) {
        this.linePainter = new CanvasLinePainter(createCanvas)
    }

    draw(ctx: CanvasRenderingContext2D, item: RenderItem, images: ImageResources): void {
        const shape = item.shape

        if (shape instanceof RenderItemArc) {
            this.drawArc(ctx, item, shape)
        } else if (shape instanceof RenderItemImage) {
            this.drawImage(ctx, shape, images)
        } else if (shape instanceof RenderItemLeaderLine) {
            this.drawLeaderLine(ctx, shape)
        } else if (shape instanceof RenderItemLine) {
            const bounds = shape.getBounds()

            if (bounds) {
                if (shape.clip) {
                    ctx.save()
                    clipToBox(ctx, shape.canvasClip)
                }

                this.linePainter.render(ctx, item, shape, bounds)

                if (shape.clip) {
                    ctx.restore()
                }
            }
        } else if (shape instanceof RenderItemRectangle) {
            this.drawRectangle(ctx, item, shape)
        } else if (shape instanceof RenderItemScrollbar) {
            this.drawScrollbar(ctx, shape)
        } else if (shape instanceof RenderItemText) {
            this.drawText(ctx, shape)
        } else {
            this.unsupported(shape)
        }
    }

    private drawArc(ctx: CanvasRenderingContext2D, item: RenderItem, shape: RenderItemArc): void {
        const drawn = shape.getDrawnShape(item.animation.init)

        if (shape.isGradient && item.fill) {
            ctx.fillStyle = ctx.strokeStyle = this.getGradient(this.arcGradients, shape).get(
                ctx,
                item.fill,
                item.gradientBounds.top,
                item.gradientBounds.bottom,
            )
        }

        if (isFullCircle(drawn.end - drawn.start)) {
            ctx.arc(drawn.x, drawn.y, shape.canvas.radius, 0, FULL_ANGLE)

            if (shape.canvas.innerRadius > 0) {
                ctx.moveTo(drawn.x + shape.canvas.innerRadius, drawn.y)
                ctx.arc(drawn.x, drawn.y, shape.canvas.innerRadius, FULL_ANGLE, 0, true)
            }
        } else if (!traceSector(ctx, drawn, shape.canvas)) {
            return
        }

        if (shape.isFill) {
            ctx.fill()
        }

        ctx.stroke()
    }

    private drawImage(ctx: CanvasRenderingContext2D, shape: RenderItemImage, images: ImageResources): void {
        if (shape.box) {
            const image = images.getImage(shape.url, shape.crossOrigin)

            if (image) {
                const box = shape.canvasBox

                ctx.drawImage(image, box.x, box.y, box.width, box.height)
            }

            return
        }

        const { x, y, size } = shape.canvas

        ctx.arc(x, y, size / 2, 0, FULL_ANGLE)

        const image = images.getImage(shape.url, shape.crossOrigin)

        if (!image) {
            ctx.fill()

            return
        }

        const dimensions = image as {
            naturalWidth?: number
            naturalHeight?: number
            width?: number
            height?: number
        }
        const naturalWidth = dimensions.naturalWidth ?? dimensions.width ?? 0
        const naturalHeight = dimensions.naturalHeight ?? dimensions.height ?? 0
        const scale = Math.max(size / naturalWidth, size / naturalHeight)
        const width = naturalWidth * scale
        const height = naturalHeight * scale

        ctx.save()
        ctx.clip()
        ctx.drawImage(image, x - width / 2, y - height / 2, width, height)
        ctx.restore()
    }

    private drawLeaderLine(ctx: CanvasRenderingContext2D, shape: RenderItemLeaderLine): void {
        const path = shape.getDrawPath()

        if (!path) {
            return
        }

        ctx.globalAlpha *= path.opacity
        ctx.beginPath()
        ctx.moveTo(path.start.x, path.start.y)
        ctx.bezierCurveTo(
            path.controlStart.x,
            path.controlStart.y,
            path.controlEnd.x,
            path.controlEnd.y,
            path.end.x,
            path.end.y,
        )
        ctx.stroke()
    }

    private drawRectangle(ctx: CanvasRenderingContext2D, item: RenderItem, shape: RenderItemRectangle): void {
        const box = shape.getDrawnBounds(item.animation.init)
        const { x, y, width, height } = box

        if (width === 0 || height === 0) {
            return
        }

        const clip = shape.renderClipBox
        const isClipped = (shape.clip !== null) && clipRoundedRectUnlessBoxInside(ctx, clip, clip.radius, box)

        ctx.roundRect(x, y, width, height, shape.canvas.radii)

        if (shape.fadeEdge && item.fill) {
            ctx.fillStyle = capFadeGradient(ctx, item.fill, shape.fadeEdge, box)
            ctx.fill()
        } else {
            const top = item.gradientBounds.top
            const gradientHeight = item.gradientBounds.bottom - top

            if (shape.isGradient && item.fill) {
                ctx.fillStyle = ctx.strokeStyle = this.getGradient(this.rectangleGradients, shape).get(
                    ctx,
                    item.fill,
                    top,
                    top + gradientHeight,
                )
            }

            if (shape.isFill) {
                ctx.fill()
            }

            ctx.stroke()
        }

        if (isClipped) {
            ctx.restore()
        }
    }

    private drawScrollbar(ctx: CanvasRenderingContext2D, shape: RenderItemScrollbar): void {
        const thumb = shape.renderThumb

        if (!thumb) {
            return
        }

        ctx.roundRect(thumb.x, thumb.y, thumb.width, thumb.height, thumb.width / 2)
        ctx.fill()
    }

    private drawText(ctx: CanvasRenderingContext2D, shape: RenderItemText): void {
        if (shape.isOutsideViewport()) {
            return
        }

        ctx.font = `${ String(shape.fontSize) }px ${ shape.fontFamily }`
        ctx.direction = TextDirection.LeftToRight
        ctx.textAlign = shape.alignment
        ctx.textBaseline = shape.baseline

        if (shape.rotate !== 0) {
            ctx.save()
            ctx.translate(shape.canvas.x, shape.canvas.y)
            ctx.rotate(shape.rotate)
            ctx.fillText(shape.value, 0, shape.baselineShift)
            ctx.restore()

            return
        }

        if (shape.orbit) {
            const { x, y } = shape.orbitBox()

            ctx.textAlign = TextAlignment.Center
            ctx.textBaseline = TextBaseline.Middle
            ctx.fillText(shape.value, x, y)

            return
        }

        if (shape.clipWidth === null) {
            ctx.fillText(shape.value, shape.canvas.x, shape.canvas.y)

            return
        }

        ctx.save()
        ctx.rect(
            shape.canvas.x - shape.canvasClipWidth * CLIP_FACTOR[shape.alignment],
            shape.canvas.y - shape.fontSize,
            shape.canvasClipWidth,
            shape.fontSize * 2,
        )
        ctx.clip()
        ctx.fillText(shape.value, shape.canvas.x, shape.canvas.y)
        ctx.restore()
    }

    private getGradient<T extends RenderItemBase>(
        gradients: WeakMap<T, GradientCache>,
        shape: T,
    ): GradientCache {
        let gradient = gradients.get(shape)

        if (!gradient) {
            gradient = new GradientCache()
            gradients.set(shape, gradient)
        }

        return gradient
    }

    private unsupported(shape: RenderItemBase): never {
        throw new Error(`Unsupported render item shape: ${ shape.constructor.name }`)
    }
}