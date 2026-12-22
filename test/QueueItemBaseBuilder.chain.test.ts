import QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import RenderItemRectangle from '@/types/RenderItemRectangle'

describe('QueueItemBaseBuilder', () => {
    it('Should return the same builder from fluent updates', () => {
        const builder = new QueueItemBaseBuilder(new RenderItemRectangle())

        expect(builder.color('red'))
            .toBe(builder)
    })

    it('Should apply updates to the built item', () => {
        const builder = new QueueItemBaseBuilder(new RenderItemRectangle())

        builder.color('red')

        expect(builder.build().color)
            .toBe('red')
    })
})