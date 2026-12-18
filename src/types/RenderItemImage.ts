import { lerp } from '@/helpers/Geometry'
import type { ImageResources } from '@/helpers/Images'
import Rectangle from '@/helpers/Rectangle'
import { FULL_ANGLE } from '@/static/constants/Index'
import type { ImageCrossOrigin } from '@/static/Enums'
import type CanvasWindow from '@/types/CanvasWindow'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import RenderItemBase from '@/types/interfaces/RenderItemBase'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type RenderItem from '@/types/RenderItem'

type ImageCanvas = Point & {
    size: number
}

export default class RenderItemImage extends RenderItemBase {
    crossOrigin?: ImageCrossOrigin

    absolute: Point = { x: 0, y: 0 }

    size = 0

    from: Point | null = null

    box: RectangleDimensions | null = null

    private readonly canvas: ImageCanvas = { x: 0, y: 0, size: 0 }

    private readonly canvasBox = Rectangle.empty()

    constructor(public url: string) {
        super()
    }

    current(morph = 1): Point {
        if (!this.from || morph >= 1) {
            return { ...this.absolute }
        }

        return {
            x: lerp(this.from.x, this.absolute.x, morph),
            y: lerp(this.from.y, this.absolute.y, morph),
        }
    }

    morphFrom(previous: RenderItemBase, morph: number): boolean {
        if (!(previous instanceof RenderItemImage)) {
            return false
        }

        this.from = previous.current(morph)

        return true
    }

    adjust(window: CanvasWindow, morph = 1): void {
        const position = this.current(morph)

        this.canvas.x = window.mapX(position.x)
        this.canvas.y = window.mapY(position.y)
        this.canvas.size = window.scaleX(this.size)

        if (this.box) {
            window.mapBox(this.box, this.canvasBox)
        }
    }

    render(ctx: CanvasRenderingContext2D, _item?: RenderItem, images?: ImageResources): void {
        if (this.box) {
            this.renderBox(ctx, images)

            return
        }

        const { x, y, size } = this.canvas

        ctx.arc(x, y, size / 2, 0, FULL_ANGLE)

        const image = this.getImage(images)

        if (!image) {
            ctx.fill()

            return
        }

        const img = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number }
        const naturalWidth = img.naturalWidth ?? img.width ?? 0
        const naturalHeight = img.naturalHeight ?? img.height ?? 0
        const scale = Math.max(size / naturalWidth, size / naturalHeight)
        const width = naturalWidth * scale
        const height = naturalHeight * scale

        ctx.save()
        ctx.clip()
        ctx.drawImage(image, x - width / 2, y - height / 2, width, height)
        ctx.restore()
    }

    private renderBox(ctx: CanvasRenderingContext2D, images?: ImageResources) {
        const image = this.getImage(images)

        if (image) {
            ctx.drawImage(image, this.canvasBox.x, this.canvasBox.y, this.canvasBox.width, this.canvasBox.height)
        }
    }

    private getImage(images?: ImageResources): CanvasImageSource | null {
        return images?.getImage(this.url, this.crossOrigin) ?? null
    }

    getBounds(): Bounds {
        if (this.box) {
            return Rectangle.toBounds(this.canvasBox)
        }

        const { x, y, size } = this.canvas

        return { left: x - size / 2, top: y - size / 2, right: x + size / 2, bottom: y + size / 2 }
    }

    isMouseOver(point: Point): boolean {
        return Math.hypot(point.x - this.canvas.x, point.y - this.canvas.y) <= this.canvas.size / 2
    }
}