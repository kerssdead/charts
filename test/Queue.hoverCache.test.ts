import CanvasRenderingBackend from '@/render/canvas/CanvasRenderingBackend'
import Queue from '@/render/Queue'
import { ItemFlag as f } from '@/static/ItemFlag'
import { LIGHT_THEME } from '@/Theme'
import CanvasWindow from '@/types/CanvasWindow'
import type Point from '@/types/Point'
import RenderItem from '@/types/RenderItem'
import RenderItemLine from '@/types/RenderItemLine'
import RenderItemRectangle from '@/types/RenderItemRectangle'

const WINDOW = new CanvasWindow(5000, 5000)

const X_STOPS = [10, 50, 100, 150, 190]

interface Line { item: RenderItem; alphas: number[] }

interface TargetContext {
    canvas: { width: number; height: number }
    setTransform: jest.Mock
    beginPath: jest.Mock
    setLineDash: jest.Mock
    stroke: jest.Mock
    fillRect: jest.Mock
    drawImage: jest.Mock
    globalAlpha: number
    fillStyle: string
}

const target = () => {
    const alphas: number[] = []
    const ctx: TargetContext = {
        canvas: { width: 200, height: 200 },
        setTransform: jest.fn(),
        beginPath: jest.fn(),
        setLineDash: jest.fn(),
        stroke: jest.fn(),
        fillRect: jest.fn(),
        globalAlpha: 1,
        fillStyle: '',
        drawImage: jest.fn(function (this: TargetContext) {
            alphas.push(this.globalAlpha)
        }),
    }

    return { ctx: ctx as unknown as CanvasRenderingContext2D, alphas }
}

const layerCanvas = () => {
    const ctx = {
        setTransform: jest.fn(),
        clearRect: jest.fn(),
        beginPath: jest.fn(),
        setLineDash: jest.fn(),
        fillRect: jest.fn(),
        globalAlpha: 1,
        fillStyle: '',
    }

    return { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement
}

const line = (key: string, y: number): Line => {
    const shape = new RenderItemLine()
    const item = new RenderItem(shape)
    const alphas: number[] = []

    shape.absolute = X_STOPS.map(x => ({ x, y }))
    shape.width = 2
    shape.adjust(WINDOW)

    item.key = key
    item.layer = 502
    item.hoverGroup = key
    item.set(f.Interactive, true)
    shape.render = jest.fn((ctx: CanvasRenderingContext2D) => {
        alphas.push(ctx.globalAlpha)
    })

    return { item, alphas }
}

const other = (key: string, layer: number) => {
    const shape = new RenderItemRectangle()
    const item = new RenderItem(shape)

    item.key = key
    item.layer = layer
    shape.render = jest.fn()

    return item
}

const setup = () => {
    const { ctx, alphas: drawnAlphas } = target()
    const canvas = { width: 200, height: 200, getContext: () => ctx } as unknown as HTMLCanvasElement
    const backend = new CanvasRenderingBackend(canvas, layerCanvas)
    const lines = [
        line('g0', 20),
        line('g1', 40),
        line('g2', 60),
        line('g3', 80),
        line('g4', 100),
    ]
    const queue = new Queue()

    queue.add([other('axis', 200), ...lines.map(({ item }) => item), other('legend', 700)])

    const reset = () => {
        drawnAlphas.length = 0

        for (const { item, alphas } of lines) {
            (item.shape.render as jest.Mock).mockClear()
            alphas.length = 0
        }
    }

    const render = (now: number, pointer: Point | null = null) => {
        queue.animate(pointer, now)
        backend.render(queue.prepare({ now, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME }), true)
        queue.completeFrame()
    }

    const counts = () => lines.map(({ item }) => (item.shape.render as jest.Mock).mock.calls.length)

    return { queue, lines, drawnAlphas, reset, render, counts }
}

describe('Caching hovered group layers', () => {
    it('Should reuse cached group layer instead of redrawing every dimmed item on hover', () => {
        const { lines, drawnAlphas, reset, render, counts } = setup()

        render(0)

        reset()

        render(100, { x: 50, y: 60 })
        render(200, { x: 50, y: 60 })

        const [g0, g1, g2, g3, g4] = counts()

        expect([g0, g1, g3, g4])
            .toEqual([0, 0, 0, 0])
        expect(g2)
            .toBeGreaterThan(0)
        expect(lines[2].alphas)
            .toContain(1)
        expect(drawnAlphas.some(alpha => alpha > 0 && alpha < 1))
            .toBe(true)
    })

    it('Should reuse cached group layer when moving hover to another item in the same group set', () => {
        const { reset, render, counts } = setup()

        render(0)

        for (const now of [100, 200, 300, 400, 500]) {
            render(now, { x: 50, y: 60 })
        }

        render(600, { x: 50, y: 100 })

        reset()

        render(700, { x: 50, y: 100 })

        const [g0, g1, g2, g3] = counts()

        expect([g0, g1, g3])
            .toEqual([0, 0, 0])
        expect(g2)
            .toBeGreaterThan(0)
    })

    it('Should not paint a live item twice when the group cache is rebuilt while a marker is visible', () => {
        const { queue, reset, render, counts } = setup()

        render(0)

        for (const now of [100, 200, 300, 400, 500]) {
            render(now, { x: 50, y: 60 })
        }

        queue.markChanged()

        reset()

        render(600, { x: 50, y: 60 })

        expect(counts().every(count => count <= 1))
            .toBe(true)
    })
})