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

interface Line { item: RenderItem; alphas: number[]; y: number }

interface LineDraw { y: number; alpha: number }

interface TargetContext {
    canvas: { width: number; height: number }
    setTransform: jest.Mock
    beginPath: jest.Mock
    moveTo: jest.Mock
    lineTo: jest.Mock
    bezierCurveTo: jest.Mock
    arc: jest.Mock
    rect: jest.Mock
    roundRect: jest.Mock
    clip: jest.Mock
    save: jest.Mock
    restore: jest.Mock
    setLineDash: jest.Mock
    stroke: jest.Mock
    fill: jest.Mock
    fillRect: jest.Mock
    clearRect: jest.Mock
    drawImage: jest.Mock
    globalAlpha: number
    fillStyle: string
}

const target = (draws: LineDraw[]) => {
    let currentY = 0
    let isLinePath = false
    let globalAlpha = 1

    const ctx: TargetContext = {
        canvas: { width: 200, height: 200 },
        setTransform: jest.fn(),
        beginPath: jest.fn(() => isLinePath = false),
        moveTo: jest.fn((_x: number, y: number) => {
            currentY = y
            isLinePath = true
        }),
        lineTo: jest.fn(),
        bezierCurveTo: jest.fn(),
        arc: jest.fn(() => isLinePath = false),
        rect: jest.fn(),
        roundRect: jest.fn(() => isLinePath = false),
        clip: jest.fn(),
        save: jest.fn(),
        restore: jest.fn(),
        setLineDash: jest.fn(),
        stroke: jest.fn(() => {
            if (isLinePath) {
                draws.push({ y: currentY, alpha: globalAlpha })
            }
        }),
        fill: jest.fn(),
        fillRect: jest.fn(),
        clearRect: jest.fn(),
        get globalAlpha() {
            return globalAlpha
        },
        set globalAlpha(value: number) {
            globalAlpha = value
        },
        fillStyle: '',
        drawImage: jest.fn(function (this: TargetContext) {
            draws.push({ y: -1, alpha: this.globalAlpha })
        }),
    }

    return { ctx: ctx as unknown as CanvasRenderingContext2D }
}

const layerCanvas = (draws: LineDraw[]) => {
    let currentY = 0
    let isLinePath = false
    let globalAlpha = 1

    const ctx: TargetContext = {
        canvas: { width: 200, height: 200 },
        setTransform: jest.fn(),
        clearRect: jest.fn(),
        beginPath: jest.fn(() => isLinePath = false),
        moveTo: jest.fn((_x: number, y: number) => {
            currentY = y
            isLinePath = true
        }),
        lineTo: jest.fn(),
        bezierCurveTo: jest.fn(),
        arc: jest.fn(() => isLinePath = false),
        rect: jest.fn(),
        roundRect: jest.fn(() => isLinePath = false),
        clip: jest.fn(),
        save: jest.fn(),
        restore: jest.fn(),
        setLineDash: jest.fn(),
        stroke: jest.fn(() => {
            if (isLinePath) {
                draws.push({ y: currentY, alpha: globalAlpha })
            }
        }),
        fill: jest.fn(),
        fillRect: jest.fn(),
        drawImage: jest.fn(),
        get globalAlpha() {
            return globalAlpha
        },
        set globalAlpha(value: number) {
            globalAlpha = value
        },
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

    return { item, alphas, y }
}

const other = (key: string, layer: number) => {
    const shape = new RenderItemRectangle()
    const item = new RenderItem(shape)

    item.key = key
    item.layer = layer

    return item
}

const setup = () => {
    const draws: LineDraw[] = []
    const { ctx } = target(draws)
    const canvas = { width: 200, height: 200, getContext: () => ctx } as unknown as HTMLCanvasElement
    const backend = new CanvasRenderingBackend(canvas, () => layerCanvas(draws))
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
        draws.length = 0

        for (const { alphas } of lines) {
            alphas.length = 0
        }
    }

    const render = (now: number, pointer: Point | null = null) => {
        queue.animate(pointer, now)
        backend.render(queue.prepare({ now, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME }), true)
        queue.completeFrame()
    }

    const counts = () => lines.map(line => {
        const lineDraws = draws.filter(draw => draw.y === line.y)

        line.alphas.push(...lineDraws.map(draw => draw.alpha))

        return lineDraws.length
    })

    return { queue, lines, draws, reset, render, counts }
}

describe('Caching hovered group layers', () => {
    it('Should reuse cached group layer instead of redrawing every dimmed item on hover', () => {
        const { lines, draws, reset, render, counts } = setup()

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
        expect(draws.some(draw => draw.y === -1 && draw.alpha > 0 && draw.alpha < 1))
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