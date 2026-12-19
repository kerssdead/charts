import ViewState from '@/charts/ViewState'
import type { ImageResources } from '@/helpers/Images'
import noop from '@/helpers/Noop'
import Legend from '@/legend/Legend'
import ChartMenu from '@/renderer/ChartMenu'
import ChartPanels from '@/renderer/ChartPanels'
import ContextMenuOverlay from '@/renderer/ContextMenuOverlay'
import FocusRing from '@/renderer/FocusRing'
import Frames from '@/renderer/Frames'
import InputRouter from '@/renderer/InputRouter'
import Renderer from '@/renderer/Renderer'
import type Scene from '@/renderer/Scene'
import TooltipOverlay from '@/renderer/TooltipOverlay'
import { ChartType } from '@/static/Enums'
import type { ThemePalette } from '@/Theme'
import type ChartSettings from '@/types/ChartSettings'

import { DARK_THEME } from './TestTheme'

export let mockFrameScene: Scene | null = null

export let mockFrameCallbacks: {
    getOverlays: () => unknown[]
    rebuildForTheme: () => void
} | null = null

const imageListeners = new Set<() => void>()

export const mockOnImageLoad = jest.fn((listener: () => void) => {
    imageListeners.add(listener)

    return () => imageListeners.delete(listener)
})

const imageResources = {
    isActive: true,
    getImage: jest.fn(() => null),
    hasPendingImages: jest.fn(() => false),
    waitForPendingImages: jest.fn(() => Promise.resolve()),
    onImageLoad: mockOnImageLoad,
    onImageSettled: jest.fn(() => noop),
    onDispose: jest.fn(() => noop),
    dispose: jest.fn(),
} as unknown as ImageResources

jest.mock('@/helpers/Canvas', () => ({
    ...jest.requireActual('@/helpers/Canvas'),
    getContext: () => ({}) as CanvasRenderingContext2D,
}))

jest.mock('@/renderer/ChartPanels', () => ({
    __esModule: true,
    default: jest.fn(() => ({
        list: [],
        canScroll: false,
        build: jest.fn(),
        animate: jest.fn(() => false),
        clear: jest.fn(),
    })),
}))

jest.mock('@/renderer/ChartMenu', () => ({
    __esModule: true,
    default: jest.fn(() => ({
        button: undefined,
        ratio: 1,
        apply: jest.fn(),
        remove: jest.fn(),
        getButtons: jest.fn(() => []),
        open: jest.fn(() => false),
    })),
}))

jest.mock('@/renderer/TooltipOverlay', () => ({
    __esModule: true,
    default: jest.fn(() => ({
        apply: jest.fn(),
        reset: jest.fn(),
        clear: jest.fn(),
        update: jest.fn(() => false),
    })),
}))

jest.mock('@/renderer/ContextMenuOverlay', () => ({
    __esModule: true,
    default: jest.fn(() => ({
        menu: undefined,
        fixedButtons: undefined,
        clear: jest.fn(),
        update: jest.fn(() => false),
    })),
}))

jest.mock('@/renderer/FocusRing', () => ({
    __esModule: true,
    default: jest.fn(() => ({
        clear: jest.fn(),
        update: jest.fn(() => false),
    })),
}))

jest.mock('@/renderer/InputRouter', () => ({
    __esModule: true,
    default: jest.fn(() => ({
        pointer: {
            attach: jest.fn(),
            detach: jest.fn(),
            closeContext: jest.fn(),
            setScrollable: jest.fn(),
            openMenu: jest.fn(),
            context: null,
        },
        position: null,
    })),
}))

jest.mock('@/legend/Legend', () => ({
    __esModule: true,
    default: jest.fn(() => ({
        reservedPaddings: { left: 0, top: 0, right: 0, bottom: 0 },
        resize: jest.fn(),
        applySettings: jest.fn(),
        destroy: jest.fn(),
        clear: jest.fn(),
    })),
}))

jest.mock('@/renderer/Frames', () => ({
    __esModule: true,
    default: jest.fn((scene: Scene, _input: unknown, callbacks: typeof mockFrameCallbacks) => {
        mockFrameScene = scene
        mockFrameCallbacks = callbacks

        return {
            request: jest.fn(),
            cancel: jest.fn(),
            drawNow: jest.fn(),
            drawClean: jest.fn(),
            suspend: jest.fn(),
            resume: jest.fn(),
            isSuspended: false,
        }
    }),
}))

const lastResult = (mock: unknown) => {
    return (mock as jest.Mock).mock.results.at(-1)?.value
}

const callsOf = (mock: unknown) => {
    return (mock as jest.Mock).mock.calls as unknown[][]
}

export const mockMenu = () => lastResult(ChartMenu)
export const mockMenuCalls = () => callsOf(ChartMenu)
export const mockPanels = () => lastResult(ChartPanels)
export const mockPanelsQueue = () => (ChartPanels as unknown as jest.Mock).mock.calls.at(-1)[0]
export const mockTooltip = () => lastResult(TooltipOverlay)
export const mockFocusRing = () => lastResult(FocusRing)
export const mockContextMenu = () => lastResult(ContextMenuOverlay)
export const mockContextMenuCalls = () => callsOf(ContextMenuOverlay)
const mockInput = () => lastResult(InputRouter)
export const mockInputCalls = () => callsOf(InputRouter)
export const mockPointer = () => mockInput().pointer
export const mockLegend = () => lastResult(Legend)
export const mockLegendCalls = () => (Legend as unknown as jest.Mock).mock.calls
export const mockFrames = () => lastResult(Frames)

export const createSettings = (overrides: Partial<ChartSettings> = {}) => {
    return {
        title: 'Chart',
        enableLegend: false,
        enableTooltip: false,
        enableMove: false,
        staticMode: false,
        disableInteractions: false,
        disableMenu: false,
        charts: [{ type: ChartType.Plot, data: { values: [] } }],
        imageResources,
        ...overrides,
    } as ChartSettings
}

export const createRenderer = (theme: ThemePalette = DARK_THEME) => {
    mockFrameScene = null
    mockFrameCallbacks = null

    const viewState = new ViewState()
    const onError = jest.fn()
    const context = {
        setTransform: jest.fn(),
        clearRect: jest.fn(),
        globalAlpha: 1,
    }
    const canvas = { getContext: () => context } as unknown as HTMLCanvasElement
    const renderer = new Renderer(
        canvas,
        viewState,
        { getPalette: () => theme, sync: () => false },
        { onError },
    )

    return { renderer, viewState, theme, onError }
}