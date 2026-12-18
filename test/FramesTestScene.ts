import Frames from '@/renderer/Frames'
import { LIGHT_THEME } from '@/Theme'
import type ChartSettings from '@/types/ChartSettings'
import type Point from '@/types/Point'

export const WINDOW = { name: 'window' }

export const SCREEN = { name: 'screen' }

export const POSITION: Point = { x: 10, y: 20 }

export const theme = { current: LIGHT_THEME }

export const RESERVED = { left: 1, top: 2, right: 3, bottom: 4 }

const pendingFrames = new Map<number, FrameRequestCallback>()

let lastFrameId = 0

export function installAnimationFrames() {
    pendingFrames.clear()

    Object.assign(globalThis, {
        requestAnimationFrame: jest.fn((callback: FrameRequestCallback) => {
            pendingFrames.set(++lastFrameId, callback)

            return lastFrameId
        }),
        cancelAnimationFrame: jest.fn((id: number) => pendingFrames.delete(id)),
    })
}

export function pendingFrameCount() {
    return pendingFrames.size
}

export function runFrame(timestamp: DOMHighResTimeStamp) {
    const callbacks = [...pendingFrames.values()]

    pendingFrames.clear()

    for (const callback of callbacks) {
        callback(timestamp)
    }
}

export function createFrames(settings: Partial<ChartSettings> = {}) {
    theme.current = LIGHT_THEME

    const renderFrame = {
        isAnimating: false,
        items: [],
        version: 0,
        ratio: 1,
        screenWidth: 0,
        screenHeight: 0,
        changed: null,
        hoveredGroups: new Set<string>(),
    }
    const queue = {
        animate: jest.fn(() => false),
        prepare: jest.fn(input => Object.assign(renderFrame, {
            screenWidth: input.screen.width,
            screenHeight: input.screen.height,
            version: queue.version,
        })),
        completeFrame: jest.fn(),
        version: 0,
    }
    const backend = { render: jest.fn(), invalidate: jest.fn(), release: jest.fn(), destroy: jest.fn() }
    const layout = { window: WINDOW, screen: SCREEN, fit: jest.fn() }
    const panels = { animate: jest.fn(() => false), list: [] }
    const input = { position: POSITION as Point | null, pointer: { context: null } }
    const overlay = { update: jest.fn(() => false) }
    const legend = { isMoving: false, getAnimatedReservedPaddings: jest.fn(() => RESERVED) }
    const syncTheme = jest.fn(() => false)
    const rebuildForTheme = jest.fn()
    const renewCanvas = jest.fn()
    const releaseLayers = jest.fn()
    const onError = jest.fn()

    const scene = {
        queue,
        backend,
        layout,
        panels,
        legend,
        settings: settings as ChartSettings,
        theme: { getPalette: () => theme.current, sync: syncTheme },
    }

    const frames = new Frames(
        scene as unknown as ConstructorParameters<typeof Frames>[0],
        input as unknown as ConstructorParameters<typeof Frames>[1],
        {
            getOverlays: () => [overlay],
            rebuildForTheme,
            renewCanvas,
            releaseLayers,
            onError,
        } as unknown as ConstructorParameters<typeof Frames>[2],
    )

    return {
        frames,
        queue,
        backend,
        layout,
        panels,
        input,
        overlay,
        legend,
        syncTheme,
        rebuildForTheme,
        renewCanvas,
        releaseLayers,
        onError,
    }
}