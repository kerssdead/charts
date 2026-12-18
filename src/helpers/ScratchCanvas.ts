import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory, getContext } from '@/helpers/CanvasFactory'

const SCRATCH_SIZE = 1

const contexts = new WeakMap<CanvasFactory, CanvasRenderingContext2D>()

export function scratchContext(factory = getCanvasFactory()): CanvasRenderingContext2D {
    let context = contexts.get(factory)

    if (!context) {
        context = getContext(factory(SCRATCH_SIZE, SCRATCH_SIZE))
        contexts.set(factory, context)
    }

    return context
}

export function resetScratchContext(factory = getCanvasFactory()): void {
    contexts.delete(factory)
}