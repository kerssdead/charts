import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { getRenderItemLine } from '@/helpers/RenderItemShapes'

const buildLine = (action: (items: QueueItemsBuilder) => void) => {
    return getRenderItemLine(QueueItemsBuilder.build(action)[0].shape)
}

describe('Building line area', () => {
    it('Should set area baseline', () => {
        expect(buildLine(items => items.line().area(400)).area.baseline)
            .toBe(400)
    })

    it('Should keep line without area by default', () => {
        expect(buildLine(items => items.line()).area.baseline)
            .toBeNull()
    })
})