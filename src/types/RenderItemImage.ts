import { lerp } from '@/helpers/Geometry'
import Rectangle from '@/helpers/Rectangle'
import type { ImageCrossOriginInput } from '@/static/Enums'
import type CanvasWindow from '@/types/CanvasWindow'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import RenderItemBase from '@/types/interfaces/RenderItemBase'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'

export type ImageDimensions = Point & {
    size: number
}

export default class RenderItemImage extends RenderItemBase {
    crossOrigin?: ImageCrossOriginInput

    absolute: Point = { x: 0, y: 0 }

    size = 0

    from: Point | null = null

    box: RectangleDimensions | null = null

    readonly canvas: ImageDimensions = { x: 0, y: 0, size: 0 }

    readonly canvasBox = Rectangle.empty()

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