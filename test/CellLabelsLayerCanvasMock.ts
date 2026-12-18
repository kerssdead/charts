import type { CanvasFactory } from '@/helpers/CanvasFactory'

interface Layer {
    width: number
    height: number
}

interface LayerContext {
    setTransform: jest.Mock
    fillText: jest.Mock
    font: string
    globalAlpha: number
    fillStyle: string
    fills: { text: string; x: number; y: number; alpha: number; color: string }[]
}

export const layers: { canvas: Layer; ctx: LayerContext }[] = []

export const createCanvas: CanvasFactory = () => {
    const canvas = { width: 0, height: 0 } as HTMLCanvasElement
    const ctx: LayerContext = {
        setTransform: jest.fn(),
        font: '',
        globalAlpha: 1,
        fillStyle: '',
        fills: [],
        fillText: jest.fn((text: string, x: number, y: number) => {
            ctx.fills.push({ text, x, y, alpha: ctx.globalAlpha, color: ctx.fillStyle })
        }),
    }

    layers.push({ canvas, ctx })

    return canvas
}

export const canvasModule = () => ({
    createCanvas,
    getContext: (canvas: Layer) => layers.find(layer => layer.canvas === canvas)?.ctx,
})

export const canvasFactoryModule = () => ({
    getCanvasFactory: () => createCanvas,
})