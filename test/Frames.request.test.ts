import { LIGHT_THEME } from '@/Theme'

import { createFrames, installAnimationFrames, pendingFrameCount, POSITION, RESERVED, runFrame, SCREEN, WINDOW } from './FramesTestScene'

beforeEach(installAnimationFrames)

describe('Requesting a frame', () => {
    it('Should draw the scene on the next animation frame', () => {
        const { frames, queue, backend, panels } = createFrames()

        frames.request()
        runFrame(100)

        expect(queue.animate)
            .toHaveBeenCalledWith(POSITION, 100, false)
        expect(panels.animate)
            .toHaveBeenCalledWith(100, WINDOW)
        expect(queue.prepare)
            .toHaveBeenCalledWith(expect.objectContaining({
                now: 100,
                window: WINDOW,
                screen: SCREEN,
                theme: LIGHT_THEME,
            }))
        expect(backend.render)
            .toHaveBeenCalledTimes(1)
    })

    it('Should request only one frame at a time', () => {
        const { frames } = createFrames()

        frames.request()
        frames.request()

        expect(pendingFrameCount())
            .toBe(1)
    })

    it('Should not request a frame while suspended', () => {
        const { frames } = createFrames()

        frames.suspend()
        frames.request()

        expect(pendingFrameCount())
            .toBe(0)
    })

    it('Should keep requesting frames while the scene is animating', () => {
        const { frames, queue } = createFrames()

        queue.prepare.mockReturnValueOnce({ isAnimating: true, items: [], version: 0 })

        frames.request()
        runFrame(100)

        expect(pendingFrameCount())
            .toBe(1)

        runFrame(116)

        expect(pendingFrameCount())
            .toBe(0)
    })

    it('Should update overlays with the current frame', () => {
        const { frames, queue, overlay } = createFrames()

        frames.request()
        runFrame(100)

        expect(overlay.update)
            .toHaveBeenCalledWith({
                queue,
                window: WINDOW,
                screen: SCREEN,
                mouse: POSITION,
                context: null,
                now: 100,
                theme: LIGHT_THEME,
                isInstant: false,
            })
    })

    it('Should fit the layout to a moving legend', () => {
        const { frames, layout, legend } = createFrames()

        legend.isMoving = true

        frames.request()
        runFrame(100)

        expect(layout.fit)
            .toHaveBeenCalledWith(RESERVED)
    })

    it('Should follow static mode for hover', () => {
        const { frames, queue } = createFrames({ staticMode: true })

        frames.request()
        runFrame(100)

        expect(queue.animate)
            .toHaveBeenCalledWith(POSITION, 100, true)
    })

    it('Should draw instantly when reduced motion is preferred', () => {
        const { frames, overlay } = createFrames()

        Object.assign(globalThis, { matchMedia: () => ({ matches: true }) })

        try {
            frames.request()
            runFrame(100)

            expect(overlay.update)
                .toHaveBeenCalledWith(expect.objectContaining({ isInstant: true }))
        } finally {
            delete (globalThis as Record<string, unknown>).matchMedia
        }
    })

    it('Should report a failed draw', () => {
        const error = new Error('Broken')
        const { frames, backend, onError } = createFrames()

        backend.render.mockImplementation(() => {
            throw error
        })

        frames.request()
        runFrame(100)

        expect(onError)
            .toHaveBeenCalledWith(error)
    })
})