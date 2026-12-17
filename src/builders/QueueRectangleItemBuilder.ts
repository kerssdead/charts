import QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import type Units from '@/helpers/Units'
import type { Axis, FadeEdge } from '@/static/Enums'
import { HorizontalAlignment, VerticalAlignment } from '@/static/Enums'
import type RectangleDimensions from '@/types/RectangleDimensions'
import RenderItemRectangle from '@/types/RenderItemRectangle'

export default class QueueRectangleItemBuilder extends QueueItemBaseBuilder<RenderItemRectangle> {
    constructor() {
        super(new RenderItemRectangle())
    }

    position(x: number, y: number): this {
        return this.chain(() => {
            this.shape.absolute.x = x
            this.shape.absolute.y = y
        })
    }

    size(width: number, height: number): this {
        return this.chain(() => {
            this.shape.absolute.width = width
            this.shape.absolute.height = height
        })
    }

    box(units: Units, { x, y, width, height }: RectangleDimensions): this {
        return this.position(units.positionX(x), units.positionY(y))
            .size(units.x(width), units.y(height))
            .align(HorizontalAlignment.Left, VerticalAlignment.Top)
    }

    fill(): this {
        return this.chain(() => this.shape.isFill = true)
    }

    gradient(): this {
        return this.chain(() => this.shape.isGradient = true)
    }

    fadeEdge(edge: FadeEdge): this {
        return this.chain(() => this.shape.fadeEdge = edge)
    }

    round(radii: number | number[]): this {
        return this.chain(() => this.shape.radii = typeof radii === 'number' ? Array<number>(4).fill(radii) : radii)
    }

    align(x: HorizontalAlignment, y: VerticalAlignment): this {
        return this.chain(() => this.shape.align = { x, y })
    }

    clip(box: RectangleDimensions, radius: number): this {
        return this.chain(() => this.shape.clip = { ...box, radius })
    }

    collapse(width: boolean, height: boolean): this {
        return this.chain(() => this.shape.collapse = { width, height })
    }

    grow(axis: Axis, origin: number): this {
        return this.chain(() => {
            this.shape.growAxis = axis
            this.shape.growOrigin = origin
        })
    }
}