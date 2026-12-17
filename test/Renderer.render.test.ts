import { createRenderer, createSettings, mockFrames } from './RendererTestData'

describe('Rendering renderer', () => {
    it('Should request a frame', () => {
        const { renderer } = createRenderer()

        renderer.apply(createSettings())
        renderer.render()

        expect(mockFrames().request)
            .toHaveBeenCalled()
    })
})