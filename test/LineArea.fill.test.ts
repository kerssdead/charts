import type { LinePath } from '@/helpers/LineArea'
import LineArea from '@/helpers/LineArea'

import { layerContext, WINDOW } from './RenderItemLineTestData'

const mockLayer: { current: unknown; requests: number[][] } = { current: null, requests: [] }

jest.mock('@/helpers/Canvas', () => ({
    ...jest.requireActual('@/helpers/Canvas'),
    offscreenLayer: (...size: number[]) => {
        mockLayer.requests.push(size.slice(0, 2))

        return mockLayer.current
    },
}))

const BOUNDS = { left: 9.5, top: 9.5, right: 50.5, bottom: 40.5 }

const fill = (left: number, right: number, ratio = 1) => {
    const ctx = { canvas: { width: 500, height: 500 }, getTransform: () => ({ a: ratio }), drawImage: jest.fn() }
    const layer = layerContext()
    const area = new LineArea()

    mockLayer.current = layer
    mockLayer.requests = []

    area.baseline = 400
    area.adjust(WINDOW, 1)
    area.fill(
        ctx as unknown as CanvasRenderingContext2D,
        '#ff0000',
        BOUNDS,
        { left, right, trace: jest.fn() } as unknown as LinePath,
    )

    return { ctx, layer }
}

describe('Filling line area', () => {
    it('Should fade area from half transparent color to transparent', () => {
        const { layer } = fill(10, 50)
        const gradient = layer.createLinearGradient.mock.results[0].value

        expect([layer.createLinearGradient.mock.calls[0], gradient.addColorStop.mock.calls])
            .toEqual([[0, 9.5, 0, 40.5], [[0, '#ff000080'], [1, '#ff000000']]])
    })

    it('Should mask area edges with edge fade', () => {
        const { layer } = fill(10, 50)

        expect([
            layer.createLinearGradient.mock.calls[1],
            layer.fillRect.mock.calls,
            layer.maskOperations,
            layer.globalCompositeOperation,
        ])
            .toEqual([[10, 0, 50, 0], [[10, 9.5, 40, 31]], ['destination-in'], 'source-over'])
    })

    it('Should copy area at device pixel ratio', () => {
        const { ctx, layer } = fill(10, 50, 2)

        expect([layer.setTransform.mock.calls, ctx.drawImage.mock.calls])
            .toEqual([
                [[1, 0, 0, 1, 0, 0], [2, 0, 0, 2, -20, -19]],
                [[layer.canvas, 0, 0, 80, 62, 10, 9.5, 40, 31]],
            ])
    })

    it('Should request a layer only as large as the area in device pixels', () => {
        fill(10, 50, 2)

        expect(mockLayer.requests)
            .toEqual([[80, 62]])
    })

    it('Should skip fill for area without width', () => {
        const { ctx } = fill(10, 10)

        expect(ctx.drawImage)
            .not.toHaveBeenCalled()
    })

    it('Should clamp offscreen layer to the target canvas bounds', () => {
        const ctx = { canvas: { width: 100, height: 80 }, getTransform: () => ({ a: 1 }), drawImage: jest.fn() }
        const layer = layerContext()
        const area = new LineArea()

        mockLayer.current = layer
        mockLayer.requests = []

        area.adjust(WINDOW, 1)
        area.fill(
            ctx as unknown as CanvasRenderingContext2D,
            '#ff0000',
            { left: 10, top: -1e12, right: 150, bottom: 50 },
            { left: 10, right: 150, trace: jest.fn() } as unknown as LinePath,
        )

        expect([mockLayer.requests, ctx.drawImage.mock.calls])
            .toEqual([[[90, 50]], [[layer.canvas, 0, 0, 90, 50, 10, 0, 90, 50]]])
    })

    it('Should skip fill when area lies completely outside the target canvas', () => {
        const ctx = { canvas: { width: 100, height: 80 }, getTransform: () => ({ a: 1 }), drawImage: jest.fn() }
        const layer = layerContext()
        const area = new LineArea()

        mockLayer.current = layer
        mockLayer.requests = []

        area.adjust(WINDOW, 1)
        area.fill(
            ctx as unknown as CanvasRenderingContext2D,
            '#ff0000',
            { left: 10, top: -500, right: 50, bottom: -100 },
            { left: 10, right: 50, trace: jest.fn() } as unknown as LinePath,
        )

        expect([mockLayer.requests, ctx.drawImage.mock.calls])
            .toEqual([[], []])
    })
})