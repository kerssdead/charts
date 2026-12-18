import { createRenderer, createSettings, mockContextMenu, mockFocusRing, mockFrames, mockMenu, mockPanels, mockPointer, mockTooltip } from './RendererTestData'

describe('Destroying renderer', () => {
    it('Should clear every render dependency', () => {
        const { renderer } = createRenderer()

        renderer.apply(createSettings())
        renderer.destroy()

        expect([
            mockPointer().detach,
            mockMenu().remove,
            mockTooltip().reset,
            mockContextMenu().clear,
            mockFocusRing().clear,
            mockFrames().cancel,
            mockPanels().clear,
        ].every(mock => mock.mock.calls.length > 0))
            .toBe(true)
    })

    it('Should clean up only once', () => {
        const { renderer } = createRenderer()

        renderer.apply(createSettings())
        renderer.destroy()

        const calls = [
            mockPointer().detach.mock.calls.length,
            mockMenu().remove.mock.calls.length,
            mockTooltip().reset.mock.calls.length,
            mockFrames().cancel.mock.calls.length,
            mockPanels().clear.mock.calls.length,
        ]

        renderer.destroy()

        expect([
            mockPointer().detach.mock.calls.length,
            mockMenu().remove.mock.calls.length,
            mockTooltip().reset.mock.calls.length,
            mockFrames().cancel.mock.calls.length,
            mockPanels().clear.mock.calls.length,
        ])
            .toEqual(calls)
    })

    it('Should ignore rendering and resizing after destruction', () => {
        const { renderer } = createRenderer()

        renderer.apply(createSettings())
        mockFrames().request.mockClear()
        mockPanels().build.mockClear()
        renderer.destroy()
        renderer.render()
        renderer.resize(600, 300, 1)
        renderer.resume()
        renderer.suspend()
        renderer.apply(createSettings())

        expect(mockFrames().request)
            .not.toHaveBeenCalled()
        expect(mockPanels().build)
            .not.toHaveBeenCalled()
    })
})