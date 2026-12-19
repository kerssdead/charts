import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import TextContext from '@/helpers/TextContext'
import CanvasWindow from '@/types/CanvasWindow'
import RenderItemText from '@/types/RenderItemText'

describe('Building text items', () => {
    it('Should store the chart font and measured geometry without retaining the text context', () => {
        const measure = jest.fn((text: string, fontSize: number) => text.length * fontSize * .5)
        const textContext = new TextContext('en-US', undefined, 'Georgia', { measure })
        const [item] = QueueItemsBuilder.build(items => {
            items.text('label')
                .orbit(0, { x: 0, y: 0, radiusX: 10, radiusY: 10 })
                .size(12)
        }, false, textContext)
        const shape = item.shape

        if (!(shape instanceof RenderItemText)) {
            throw new Error('Expected a text shape')
        }

        const box = shape.leaderBox(new CanvasWindow(100, 100), 1)

        expect([shape.fontFamily, box.halfWidth, measure])
            .toEqual([
                'Georgia',
                15,
                expect.objectContaining({ mock: expect.objectContaining({ calls: [['label', 12, 'Georgia']] }) }),
            ])
        expect('textContext' in item)
            .toBe(false)
    })
})