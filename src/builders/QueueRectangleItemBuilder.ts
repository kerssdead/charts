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

    position(x: number, y: number) {
        this.shape.absolute.x = x
        this.shape.absolute.y = y

        return this
    }

    size(width: number, height: number) {
        this.shape.absolute.width = width
        this.shape.absolute.height = height

        return this
    }

    box(units: Units, { x, y, width, height }: RectangleDimensions) {
        return this.position(units.positionX(x), units.positionY(y))
            .size(units.x(width), units.y(height))
            .align(HorizontalAlignment.Left, VerticalAlignment.Top)
    }

    fill() {
        this.shape.isFill = true

        return this
    }

    gradient() {
        this.shape.isGradient = true

        return this
    }

    fadeEdge(edge: FadeEdge) {
        this.shape.fadeEdge = edge

        return this
    }

    round(radii: number | number[]) {
        this.shape.radii = typeof radii === 'number' ? Array<number>(4).fill(radii) : radii

        return this
    }

    align(x: HorizontalAlignment, y: VerticalAlignment) {
        this.shape.align = { x, y }

        return this
    }

    clip(box: RectangleDimensions, radius: number) {
        this.shape.clip = { ...box, radius }

        return this
    }

    collapse(width: boolean, height: boolean) {
        this.shape.collapse = { width, height }

        return this
    }

    grow(axis: Axis, origin: number) {
        this.shape.growAxis = axis
        this.shape.growOrigin = origin

        return this
    }
}