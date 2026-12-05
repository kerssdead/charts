import QueueRectangleItemBuilder from '@/builders/QueueRectangleItemBuilder'
import QueueItemsBuilder from '@/builders/QueueItemsBuilder'

describe('Initializing builder item', () => {
    it('Should start invisible when fading in', () => {
        expect(new QueueRectangleItemBuilder().init(300, 100, true).build().animation.visibility)
            .toBe(0)
    })

    it('Should stay visible when not fading in', () => {
        expect(new QueueRectangleItemBuilder().init(300, 100, false).build().animation.visibility)
            .toBe(1)
    })

    it('Should restore visibility when the queue is already initialized', () => {
        const builder = new QueueItemsBuilder(true)

        builder.rect().init(300, 100, true)

        expect(builder.build()[0].animation.visibility)
            .toBe(1)
    })
})