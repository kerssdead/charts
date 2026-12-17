import { LIGHT_THEME } from '@/Theme'

import { createFrames, installAnimationFrames, pendingFrameCount, SCREEN, WINDOW } from './FramesTestScene'

beforeEach(installAnimationFrames)

describe('Drawing a frame now', () => {
    it('Should draw immediately', () => {
        const { frames, queue } = createFrames()

        frames.drawNow()

        expect(queue.render)
            .toHaveBeenCalledWith(expect.objectContaining({
                now: expect.any(Number),
                window: WINDOW,
                screen: SCREEN,
                theme: LIGHT_THEME,
            }), false)
    })

    it('Should cancel the pending frame', () => {
        const { frames } = createFrames()

        frames.request()
        frames.drawNow()

        expect(pendingFrameCount())
            .toBe(0)
    })

    it('Should not draw while suspended', () => {
        const { frames, queue } = createFrames()

        frames.suspend()
        frames.drawNow()

        expect(queue.render)
            .not.toHaveBeenCalled()
    })
})