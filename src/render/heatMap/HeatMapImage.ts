import type { Extent } from '@/render/heatMap/HeatMapLayout'
import type { ImageCrossOriginInput } from '@/static/Enums'
import type ImageDimensionsProvider from '@/types/ImageDimensionsProvider'

const FLUSH_DELAY = 1500

interface Waiting {
    crossOrigin: ImageCrossOriginInput | undefined
    owners: Map<object, () => void>
}

interface WaitingState {
    waiting: Map<string, Waiting>
    resources: ImageDimensionsProvider
    removeListener: (() => void) | null
    removeDisposeListener: (() => void) | null
    flushTimer: ReturnType<typeof setTimeout> | null
}

export interface ImageRequest {
    url: string
    crossOrigin: ImageCrossOriginInput | undefined
    owner: object
    onLoad: (() => void) | undefined
    resources: ImageDimensionsProvider
}

const states = new WeakMap<ImageDimensionsProvider, WaitingState>()

export function getImageExtent({ url, crossOrigin, owner, onLoad, resources }: ImageRequest): Extent | null {
    const extent = resources.getImageDimensions(url, crossOrigin)

    if (extent) {
        return extent
    }

    if (onLoad) {
        wait({ url, crossOrigin, owner, onLoad, resources })
    }

    return null
}

function wait({ url, crossOrigin, owner, onLoad, resources }: {
    url: string
    crossOrigin: ImageCrossOriginInput | undefined
    owner: object
    onLoad: () => void
    resources: ImageDimensionsProvider
}): void {
    const state = getState(resources)
    const key = `${ String(crossOrigin) } ${ url }`
    const entry = state.waiting.get(key) ?? { crossOrigin, owners: new Map() }

    entry.owners.set(owner, onLoad)
    state.waiting.set(key, entry)
}

function getState(resources: ImageDimensionsProvider): WaitingState {
    let state = states.get(resources)

    if (state) {
        return state
    }

    state = {
        waiting: new Map(),
        resources,
        removeListener: null,
        removeDisposeListener: null,
        flushTimer: null,
    }
    state.removeListener = resources.onImageSettled(() => {
        check(state)
    })
    state.removeDisposeListener = resources.onDispose(() => {
        dispose(state)
    })
    states.set(resources, state)

    return state
}

function check(state: WaitingState): void {
    for (const [key, { crossOrigin }] of state.waiting) {
        const url = key.slice(key.indexOf(' ') + 1)

        if (!state.resources.getImageDimensions(url, crossOrigin)) {
            state.flushTimer ??= setTimeout(() => {
                flush(state)
            }, FLUSH_DELAY)

            return
        }
    }

    flush(state)
}

function flush(state: WaitingState): void {
    state.removeListener?.()
    state.removeListener = null

    if (state.flushTimer) {
        clearTimeout(state.flushTimer)
    }

    state.flushTimer = null

    const callbacks = new Set([...state.waiting.values()].flatMap(entry => [...entry.owners.values()]))

    state.waiting.clear()
    state.removeDisposeListener?.()
    state.removeDisposeListener = null
    states.delete(state.resources)

    queueMicrotask(() => {
        if (state.resources.isActive) {
            callbacks.forEach(callback => {
                callback()
            })
        }
    })
}

function dispose(state: WaitingState): void {
    state.removeListener?.()
    state.removeListener = null
    state.removeDisposeListener?.()
    state.removeDisposeListener = null

    if (state.flushTimer) {
        clearTimeout(state.flushTimer)
    }

    state.flushTimer = null
    state.waiting.clear()
    states.delete(state.resources)
}