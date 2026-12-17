import QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import RenderItemArc from '@/types/RenderItemArc'

export default class QueueArcItemBuilder extends QueueItemBaseBuilder<RenderItemArc> {
    constructor() {
        super(new RenderItemArc())
    }

    position(x: number, y: number): this {
        return this.chain(() => this.shape.absolute = { x, y })
    }

    radius(radius: number): this {
        return this.chain(() => this.shape.radius = radius)
    }

    innerRadius(radius: number): this {
        return this.chain(() => this.shape.innerRadius = radius)
    }

    gap(gap: number): this {
        return this.chain(() => this.shape.gap = gap)
    }

    cornerRadius(radius: number): this {
        return this.chain(() => this.shape.cornerRadius = radius)
    }

    startAngle(angle: number): this {
        return this.chain(() => this.shape.startAngle = angle)
    }

    endAngle(angle: number): this {
        return this.chain(() => this.shape.endAngle = angle)
    }

    pull(distance: number): this {
        return this.chain(() => this.shape.pull = distance)
    }

    gradient(): this {
        return this.chain(() => this.shape.isGradient = true)
    }

    grow(angle: number): this {
        return this.chain(() => this.shape.growOrigin = angle)
    }

    fill(isFill = true): this {
        return this.chain(() => this.shape.isFill = isFill)
    }
}