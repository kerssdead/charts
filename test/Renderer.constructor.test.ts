import Sector from '@/types/Sector'

import {
    createRenderer,
    createSettings,
    mockContextMenu,
    mockContextMenuCalls,
    mockFrameCallbacks,
    mockFrames,
    mockFrameScene,
    mockInputCalls,
    mockLegendCalls,
    mockMenu,
    mockMenuCalls,
    mockOnImageLoad,
    mockPanels,
    mockPointer,
} from './RendererTestData'

const lastArgs = (calls: unknown[][]) => calls.at(-1) ?? []

describe('Creating renderer', () => {
    it('Should open the input menu from the menu button', () => {
        createRenderer()

        const openMenu = lastArgs(mockMenuCalls())[2] as (point: { x: number; y: number }) => void
        openMenu({ x: 1, y: 2 })

        expect(mockPointer().openMenu)
            .toHaveBeenCalledWith({ x: 1, y: 2 })
    })

    it('Should draw clean frame when the menu asks for it', () => {
        createRenderer()

        const drawClean = lastArgs(mockMenuCalls())[3] as () => void
        drawClean()

        expect(mockFrames().drawClean)
            .toHaveBeenCalled()
    })

    it('Should close the context from the context menu', () => {
        createRenderer()

        const closeContext = lastArgs(mockContextMenuCalls())[1] as () => void
        closeContext()

        expect(mockPointer().closeContext)
            .toHaveBeenCalled()
    })

    it('Should report context menu action errors', () => {
        const { onError } = createRenderer()
        const error = new Error('failed')

        const guardAction = lastArgs(mockContextMenuCalls())[2] as (action: () => void) => void
        guardAction(() => {
            throw error
        })

        expect(onError)
            .toHaveBeenCalledWith(error)
    })

    it('Should provide menu buttons as fixed context menu buttons', () => {
        createRenderer()

        expect(mockContextMenu().fixedButtons())
            .toBe(mockMenu().getButtons.mock.results[0].value)
    })

    it('Should render when input changes', () => {
        const { renderer } = createRenderer()
        renderer.apply(createSettings())

        const handlers = lastArgs(mockInputCalls())[2] as { onChange: () => void }
        handlers.onChange()

        expect(mockFrames().request)
            .toHaveBeenCalled()
    })

    it('Should give input the current settings', () => {
        const { renderer } = createRenderer()
        const settings = createSettings()

        renderer.apply(settings)

        expect((lastArgs(mockInputCalls())[1] as { settings: unknown }).settings)
            .toBe(settings)
        expect(mockFrameScene?.settings)
            .toBe(settings)
    })

    it('Should sync theme for frames', () => {
        createRenderer()

        expect(mockFrameScene?.theme.sync())
            .toBe(false)
    })

    it('Should rebuild panels animated when the theme changes', () => {
        const { renderer } = createRenderer()

        renderer.resize(600, 300, 1)
        renderer.apply(createSettings())
        mockPanels().build.mockClear()
        mockFrameCallbacks?.rebuildForTheme()

        expect(mockPanels().build)
            .toHaveBeenCalledWith(expect.objectContaining({ isInitialized: true }))
    })

    it('Should render when an image is loaded', () => {
        const { renderer } = createRenderer()
        renderer.apply(createSettings())

        const onLoad = mockOnImageLoad.mock.calls.at(-1)?.[0] as (() => void) | undefined

        onLoad?.()

        expect(mockFrames().request)
            .toHaveBeenCalled()
    })

    it('Should tell the menu which values are disabled', () => {
        const { renderer, viewState } = createRenderer()
        const value = new Sector({ id: 'a', value: 1 })

        renderer.apply(createSettings())
        viewState.toggleDisabled(value)

        expect(mockMenu().apply.mock.calls[0][1](value))
            .toBe(true)
    })

    it('Should rebuild panels animated when the legend changes', () => {
        const { renderer } = createRenderer()

        renderer.resize(600, 300, 1)
        renderer.apply(createSettings({ enableLegend: true }))
        mockPanels().build.mockClear()
        const onChange = lastArgs(mockLegendCalls())[2] as () => void
        onChange()

        expect(mockPanels().build)
            .toHaveBeenCalledWith(expect.objectContaining({ isInitialized: true }))
    })
})