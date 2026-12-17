import { Events } from '@/static/Enums'

import { canvas, event, handlers, installPointerEnvironment, pointer } from './PointerTestData'

installPointerEnvironment()

const animationFrames: FrameRequestCallback[] = []

beforeEach(() => {
    animationFrames.length = 0
    globalThis.requestAnimationFrame = jest.fn(callback => {
        animationFrames.push(callback)

        return animationFrames.length
    })
})

const flushAnimationFrames = () => {
    let time = 0

    while (animationFrames.length > 0) {
        const frame = animationFrames.shift()

        if (frame) {
            frame(time += 16.7)
        }
    }
}

describe('Pointer wheel', () => {
    it('Should zoom with move enabled and ctrl pressed', () => {
        const result = handlers()
        const target = pointer(result, true)

        canvas.dispatchEvent(event(Events.Wheel, {
            deltaY: 100,
            deltaMode: 0,
            ctrlKey: true,
            offsetX: 50,
            offsetY: 50,
        }, true))
        flushAnimationFrames()

        expect(result.onChange)
            .toHaveBeenCalled()
        expect(target.position)
            .toBeNull()
    })

    it('Should scroll without a modifier', () => {
        const result = handlers()

        result.scrollBy = jest.fn(() => true)

        const target = pointer(result)

        target.setScrollable(true)

        canvas.dispatchEvent(event(Events.Wheel, {
            deltaY: 100,
            deltaMode: 0,
            offsetX: 10,
            offsetY: 10,
        }, true))

        expect(result.scrollBy)
            .toHaveBeenCalledWith({ x: 10, y: 10 }, 100)
        expect(result.onChange)
            .toHaveBeenCalled()
    })

    it('Should multiply line deltas', () => {
        const result = handlers()

        result.scrollBy = jest.fn(() => true)

        const target = pointer(result)

        target.setScrollable(true)

        canvas.dispatchEvent(event(Events.Wheel, {
            deltaY: 2,
            deltaMode: WheelEvent.DOM_DELTA_LINE,
            offsetX: 0,
            offsetY: 0,
        }))

        expect(result.scrollBy)
            .toHaveBeenCalledWith({ x: 0, y: 0 }, 32)
    })
})