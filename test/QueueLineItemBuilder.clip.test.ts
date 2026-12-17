import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { getRenderItemLine } from '@/helpers/RenderItemShapes'

const BOX = { x: 1, y: 2, width: 3, height: 4 }

const buildLine = (action: (items: QueueItemsBuilder) => void) => {
    return getRenderItemLine(QueueItemsBuilder.build(action)[0].shape)
}

describe('Building line clip', () => {
    it('Should set clip box', () => {
        expect(buildLine(items => items.line().clip(BOX)).clip)
            .toEqual(BOX)
    })

    it('Should keep line without clip by default', () => {
        expect(buildLine(items => items.line()).clip)
            .toBeNull()
    })
})