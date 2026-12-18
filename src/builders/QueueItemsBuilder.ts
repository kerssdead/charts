import QueueArcItemBuilder from '@/builders/QueueArcItemBuilder'
import QueueCellsItemBuilder from '@/builders/QueueCellsItemBuilder'
import QueueFieldItemBuilder from '@/builders/QueueFieldItemBuilder'
import QueueImageItemBuilder from '@/builders/QueueImageItemBuilder'
import type QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import QueueLeaderLineItemBuilder from '@/builders/QueueLeaderLineItemBuilder'
import QueueLineItemBuilder from '@/builders/QueueLineItemBuilder'
import QueueRectangleItemBuilder from '@/builders/QueueRectangleItemBuilder'
import QueueTextItemBuilder from '@/builders/QueueTextItemBuilder'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import noop from '@/helpers/Noop'
import type TextContext from '@/helpers/TextContext'
import type LeaderOrigin from '@/types/interfaces/LeaderOrigin'
import type RenderItemBase from '@/types/interfaces/RenderItemBase'
import type RenderItem from '@/types/RenderItem'

export type QueueAction = (items: QueueItemsBuilder) => void

export default class QueueItemsBuilder {
    private readonly items: RenderItem[] = []

    private current: QueueItemBaseBuilder | null = null

    constructor(
        private readonly isInitialized = false,
        readonly textContext?: TextContext,
        private readonly createCanvas: CanvasFactory = getCanvasFactory(),
    ) {
    }

    build(): RenderItem[] {
        this.add()

        return this.items
    }

    private next<T extends QueueItemBaseBuilder>(builder: T): T {
        this.add()

        this.current = builder

        return builder
    }

    line(): QueueLineItemBuilder {
        return this.next(new QueueLineItemBuilder(this.createCanvas))
    }

    rect(): QueueRectangleItemBuilder {
        return this.next(new QueueRectangleItemBuilder())
    }

    arc(): QueueArcItemBuilder {
        return this.next(new QueueArcItemBuilder())
    }

    leaderLine(origin: QueueItemBaseBuilder<RenderItemBase & LeaderOrigin>): QueueLeaderLineItemBuilder {
        return this.next(new QueueLeaderLineItemBuilder(origin))
    }

    text(text: string): QueueTextItemBuilder {
        return this.next(new QueueTextItemBuilder(text, this.textContext))
    }

    field(): QueueFieldItemBuilder {
        return this.next(new QueueFieldItemBuilder())
    }

    cells(): QueueCellsItemBuilder {
        return this.next(new QueueCellsItemBuilder())
    }

    image(url: string): QueueImageItemBuilder {
        return this.next(new QueueImageItemBuilder(url))
    }

    static build(
        actions: QueueAction | QueueAction[],
        isInitialized = false,
        textContext?: TextContext,
        createCanvas?: CanvasFactory,
    ): RenderItem[] {
        const builder = new QueueItemsBuilder(isInitialized, textContext, createCanvas)

        for (const action of Array.isArray(actions) ? actions : [actions]) {
            action(builder)
        }

        return builder.build()
    }

    static readonly empty: QueueAction = () => {
        noop()
    }

    private add() {
        if (this.current === null) {
            return
        }

        const item = this.current.build()
        if (this.isInitialized) {
            item.animation.init = 1
            item.animation.initDuration = 0
            item.animation.initFade = false
            item.animation.visibility = 1
        }

        this.items.push(item)
    }
}