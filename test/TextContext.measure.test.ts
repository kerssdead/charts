import type { CanvasFactory } from '@/helpers/CanvasFactory'
import TextContext, { CanvasTextMeasurer } from '@/helpers/TextContext'
import { SYSTEM_FONT_FAMILY } from '@/static/Typography'

afterEach(() => {
    delete (globalThis as Record<string, unknown>).document
})

const createMeasurer = () => {
    const ctx = {
        font: '',
        measureText: jest.fn((text: string) => ({ width: text.length * 100 })),
    }
    const createCanvas = jest.fn(() => ({ getContext: () => ctx }) as unknown as HTMLCanvasElement)

    return { ctx, createCanvas: createCanvas as unknown as CanvasFactory, createCanvasMock: createCanvas }
}

describe('Measuring text with canvas', () => {
    it('Should cache measurements by text and font and clear them on request', () => {
        const { ctx, createCanvas, createCanvasMock } = createMeasurer()
        const measurer = new CanvasTextMeasurer(createCanvas)

        expect([
            measurer.measure('ab', 10, 'Arial'),
            measurer.measure('ab', 20, 'Arial'),
            measurer.measure('cd', 10, 'Arial'),
            measurer.measure('cd', 10, 'Times'),
        ])
            .toEqual([20, 40, 20, 20])
        expect([createCanvasMock.mock.calls.length, ctx.measureText.mock.calls.length, ctx.font])
            .toEqual([1, 3, '100px Times'])

        measurer.clear()

        expect(measurer.measure('ab', 10, 'Times'))
            .toBe(20)
        expect(ctx.measureText)
            .toHaveBeenCalledTimes(4)
    })

    it('Should evict the oldest half of the measurement cache at its limit', () => {
        const { ctx, createCanvas, createCanvasMock } = createMeasurer()
        const measurer = new CanvasTextMeasurer(createCanvas)

        for (let index = 0; index < 10000; index++) {
            measurer.measure(String(index), 10, 'Arial')
        }

        measurer.measure('new', 10, 'Arial')
        measurer.measure('0', 10, 'Arial')
        measurer.measure('5000', 10, 'Arial')

        expect([createCanvasMock.mock.calls.length, ctx.measureText.mock.calls.length])
            .toEqual([1, 10002])
    })
})

describe('Text context', () => {
    it('Should normalize its font family and pass it to the measurer', () => {
        const measurer = { measure: jest.fn(() => 12), clear: jest.fn() }
        const context = new TextContext('fr', undefined, '  Inter  ', measurer)

        expect(context.stringWidth())
            .toBe(0)
        expect(context.stringWidth('label', 18))
            .toBe(12)
        expect(measurer.measure)
            .toHaveBeenCalledWith('label', 18, 'Inter')

        context.clearMeasurements()

        expect(measurer.clear)
            .toHaveBeenCalledTimes(1)
    })

    it('Should provide a canvas measurer when none is injected', () => {
        const ctx = { font: '', measureText: jest.fn(() => ({ width: 200 })) }
        const canvas = {
            width: 0,
            height: 0,
            style: {},
            setAttribute: jest.fn(),
            getContext: jest.fn(() => ctx),
        }
        const createElement = jest.fn(() => canvas)

        Object.assign(globalThis, { document: { createElement } })

        const context = new TextContext(undefined, undefined, undefined)

        expect(context.stringWidth('label', 14))
            .toBe(28)
        expect([createElement, ctx.font])
            .toEqual([expect.any(Function), `100px ${ SYSTEM_FONT_FAMILY }`])
        expect(createElement)
            .toHaveBeenCalledTimes(1)
    })
})