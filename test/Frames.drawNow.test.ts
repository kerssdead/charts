import { LIGHT_THEME } from '@/Theme'

import { createFrames, installAnimationFrames, pendingFrameCount, SCREEN, WINDOW } from './FramesTestScene'

beforeEach(installAnimationFrames)

describe('Drawing a frame now', () => {
    it('Should draw immediately', () => {
        const { frames, queue, backend } = createFrames()

        frames.drawNow()

        expect(queue.prepare)
            .toHaveBeenCalledWith(expect.objectContaining({
                now: expect.any(Number),
                window: WINDOW,
                screen: SCREEN,
                theme: LIGHT_THEME,
            }))
        expect(backend.render)
            .toHaveBeenCalledTimes(1)
    })

    it('Should cancel the pending frame', () => {
        const { frames } = createFrames()

        frames.request()
        frames.drawNow()

        expect(pendingFrameCount())
            .toBe(0)
    })

    it('Should not draw while suspended', () => {
        const { frames, backend } = createFrames()

        frames.suspend()
        frames.drawNow()

        expect(backend.render)
            .not.toHaveBeenCalled()
    })
})