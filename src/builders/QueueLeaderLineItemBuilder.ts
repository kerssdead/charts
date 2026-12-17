import QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import type LeaderOrigin from '@/types/interfaces/LeaderOrigin'
import type LeaderTarget from '@/types/interfaces/LeaderTarget'
import type RenderItemBase from '@/types/interfaces/RenderItemBase'
import RenderItemLeaderLine from '@/types/RenderItemLeaderLine'

export default class QueueLeaderLineItemBuilder extends QueueItemBaseBuilder<RenderItemLeaderLine> {
    constructor(origin: QueueItemBaseBuilder<RenderItemBase & LeaderOrigin>) {
        super(new RenderItemLeaderLine(origin.shape, origin.build()))

        this.fade(false)
    }

    gap(gap: number): this {
        return this.chain(() => this.shape.gap = gap)
    }

    length(length: number): this {
        return this.chain(() => this.shape.length = length)
    }

    offset(angle: number): this {
        return this.chain(() => this.shape.offset = angle)
    }

    anchor(angle: number): this {
        return this.chain(() => this.shape.anchor = angle)
    }

    target(target: QueueItemBaseBuilder<RenderItemBase & LeaderTarget>): this {
        return this.chain(() => {
            this.shape.target = target.shape
            this.shape.targetItem = target.build()
        })
    }
}