import { normalize } from '@/charts/Settings'
import noop from '@/helpers/Noop'
import OCharts from '@/OCharts'
import ChartPanels from '@/renderer/ChartPanels'
import { ChartType } from '@/static/Enums'
import type ChartOptions from '@/types/ChartOptions'

const DRAW_CALLS = ['fill', 'stroke', 'fillRect', 'fillText', 'drawImage'] as const

type DrawCall = typeof DRAW_CALLS[number]

interface MockCanvas {
    width: number
    height: number
    style: { touchAction: string }
    calls: Record<DrawCall, number>
    getContext: () => CanvasRenderingContext2D
}

interface ChartCase {
    type: ChartType
    data: object
}

const BASE = {
    staticMode: true,
    enableLegend: true,
    pixelRatio: 2,
    width: 800,
    height: 400,
}

const PIE = {
    values: [{ label: 'A', value: 40 }, { label: 'B', value: 60 }],
}

function createImage() {
    return { width: 64, height: 64, naturalWidth: 64, naturalHeight: 64 }
}

function heatMapData(image: string) {
    return {
        image,
        alive: true,
        smooth: true,
        resolution: 20,
        width: 400,
        height: 200,
        radius: 20,
        values: [
            { x: 100, y: 100, value: 1 },
            { x: 200, y: 80, value: 2 },
            { x: 300, y: 120, value: 3 },
        ],
    }
}

function createMockContext(canvas: MockCanvas): CanvasRenderingContext2D {
    const createImageData = (width: number, height: number) => ({
        width,
        height,
        data: new Uint8ClampedArray(width * height * 4),
    })

    return {
        canvas,
        globalAlpha: 1, lineWidth: 1, lineJoin: 'miter', fillStyle: '', strokeStyle: '',
        font: '', textAlign: 'left', textBaseline: 'alphabetic', direction: 'ltr', imageSmoothingEnabled: true,
        arc: noop, beginPath: noop, bezierCurveTo: noop, clearRect: noop, clip: noop, closePath: noop,
        lineTo: noop, moveTo: noop, rect: noop, restore: noop, rotate: noop, roundRect: noop, save: noop,
        scale: noop, setLineDash: noop, setTransform: noop, translate: noop, putImageData: noop,
        drawImage: () => canvas.calls.drawImage++,
        fill: () => canvas.calls.fill++,
        fillRect: () => canvas.calls.fillRect++,
        fillText: () => canvas.calls.fillText++,
        stroke: () => canvas.calls.stroke++,
        createLinearGradient: () => ({ addColorStop: noop }),
        getLineDash: () => [],
        getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
        getImageData: (_x: number, _y: number, width: number, height: number) => createImageData(width, height),
        createImageData,
        measureText: (text: string) => ({ width: text.length * 7 }),
    } as unknown as CanvasRenderingContext2D
}

function createMockCanvas(width = 0, height = 0): MockCanvas {
    const canvas: MockCanvas = {
        width,
        height,
        style: { touchAction: '' },
        calls: { fill: 0, stroke: 0, fillRect: 0, fillText: 0, drawImage: 0 },
        getContext: () => createMockContext(canvas),
    }

    return canvas
}

function drawCalls(canvas: MockCanvas) {
    return DRAW_CALLS.reduce((total, name) => total + canvas.calls[name], 0)
}

function createOptions(type: ChartType, data: object, extra: Partial<ChartOptions> = {}) {
    return {
        ...BASE,
        type,
        data,
        createCanvas: createMockCanvas,
        loadImage: () => Promise.resolve(createImage() as unknown as CanvasImageSource),
        ...extra,
    } as unknown as ChartOptions
}

function createChart(canvas: MockCanvas, options: ChartOptions) {
    return OCharts.chart(canvas as unknown as HTMLCanvasElement, options)
}

const CASES: ChartCase[] = [
    {
        type: ChartType.Plot,
        data: {
            xType: 'number',
            values: [{ type: 'line', label: 'Line', values: [{ x: 1, y: 10 }, { x: 2, y: 20 }] }],
        },
    },
    { type: ChartType.Pie, data: PIE },
    { type: ChartType.Gauge, data: { min: 0, max: 100, values: [{ label: 'Done', value: 72 }] } },
    {
        type: ChartType.TreeMap,
        data: { values: [{ label: 'Group', sectors: [{ label: 'Item', value: 10 }] }] },
    },
    {
        type: ChartType.SegmentedBar,
        data: {
            values: [{ id: 'a', label: 'Part A', value: 20 }],
            stops: [{ id: 's', label: 'Stop', value: 10 }],
        },
    },
    {
        type: ChartType.TreeBar,
        data: {
            values: [{
                id: 'row',
                label: 'Row',
                parts: [{ id: 'p', value: 10 }],
                children: [{ id: 'child', label: 'Child', parts: [{ id: 'cp', value: 5 }] }],
            }],
        },
    },
    { type: ChartType.HeatMap, data: heatMapData('https://example.com/alive.png') },
]

const BROWSER_GLOBALS = [
    'document',
    'window',
    'requestAnimationFrame',
    'ResizeObserver',
    'DOMRect',
    'Image',
    'getComputedStyle',
]

afterEach(() => {
    jest.restoreAllMocks()

    delete (globalThis as any).matchMedia
})

describe('Rendering charts headlessly', () => {
    it('Should run without browser globals', () => {
        for (const name of BROWSER_GLOBALS) {
            expect((globalThis as Record<string, unknown>)[name])
                .toBeUndefined()
        }
    })

    it.each(CASES)('Should render $type on an external canvas', async ({ type, data }) => {
        const canvas = createMockCanvas()
        const chart = createChart(canvas, createOptions(type, data))

        expect(canvas.width)
            .toBe(1600)
        expect(canvas.height)
            .toBe(800)

        await expect(chart.whenReady())
            .resolves.toBeUndefined()

        expect(drawCalls(canvas))
            .toBeGreaterThan(0)
        expect(() => {
            chart.destroy()
        })
            .not.toThrow()
    })

    it('Should render through options.canvas', () => {
        const canvas = createMockCanvas()
        const options = createOptions(ChartType.Pie, PIE, { canvas: canvas as unknown as HTMLCanvasElement })
        const chart = OCharts.chart(null, options)

        expect(canvas.width)
            .toBe(1600)
        expect(canvas.height)
            .toBe(800)
        expect(drawCalls(canvas))
            .toBeGreaterThan(0)
        expect(() => {
            chart.destroy()
        })
            .not.toThrow()
    })

    it('Should await a deferred image and render again', async () => {
        let resolve: (image: CanvasImageSource) => void = () => {
            noop()
        }

        const image = createImage()
        const loadImage = () => new Promise<CanvasImageSource>(done => resolve = done)
        const canvas = createMockCanvas()
        const options = createOptions(
            ChartType.HeatMap,
            heatMapData('https://example.com/deferred.png'),
            { loadImage },
        )
        const chart = createChart(canvas, options)
        const before = drawCalls(canvas)
        const ready = chart.whenReady()

        expect(before)
            .toBeGreaterThan(0)

        resolve(image as unknown as CanvasImageSource)

        await ready

        expect(drawCalls(canvas))
            .toBeGreaterThan(before)
        expect(() => {
            chart.destroy()
        })
            .not.toThrow()
    })

    it('Should keep canvas factories and image loaders independent between simultaneous charts', async () => {
        const firstCanvas = createMockCanvas()
        const secondCanvas = createMockCanvas()
        const firstFactory = jest.fn(createMockCanvas)
        const secondFactory = jest.fn(createMockCanvas)
        const firstImage = createImage()
        const secondImage = { ...createImage(), width: 128, height: 128, naturalWidth: 128, naturalHeight: 128 }
        const firstLoader = jest.fn(() => Promise.resolve(firstImage as unknown as CanvasImageSource))
        const secondLoader = jest.fn(() => Promise.resolve(secondImage as unknown as CanvasImageSource))
        const url = 'https://example.com/shared.png'
        const first = createChart(firstCanvas, createOptions(
            ChartType.HeatMap,
            heatMapData(url),
            { createCanvas: firstFactory, loadImage: firstLoader },
        ))
        const second = createChart(secondCanvas, createOptions(
            ChartType.HeatMap,
            heatMapData(url),
            { createCanvas: secondFactory, loadImage: secondLoader },
        ))

        await Promise.all([first.whenReady(), second.whenReady()])

        expect(firstFactory)
            .toHaveBeenCalled()
        expect(secondFactory)
            .toHaveBeenCalled()
        expect([firstLoader.mock.calls, secondLoader.mock.calls])
            .toEqual([[[url]], [[url]]])
        expect(firstCanvas.calls.drawImage)
            .toBeGreaterThan(0)
        expect(secondCanvas.calls.drawImage)
            .toBeGreaterThan(0)

        const secondCalls = drawCalls(secondCanvas)

        first.destroy()
        second.render()

        expect(drawCalls(secondCanvas))
            .toBeGreaterThan(secondCalls)
        second.destroy()
    })

    it('Should resize headless dimensions when settings are applied', () => {
        const canvas = createMockCanvas()
        const chart = createChart(canvas, createOptions(ChartType.Pie, PIE))
        const build = jest.spyOn(ChartPanels.prototype, 'build')

        build.mockClear()

        chart.applySettings(createOptions(ChartType.Pie, PIE, { width: 400, height: 200, pixelRatio: 1 }))

        expect(canvas.width)
            .toBe(400)
        expect(canvas.height)
            .toBe(200)
        expect(drawCalls(canvas))
            .toBeGreaterThan(0)
        expect(build)
            .toHaveBeenCalledTimes(1)
        expect(() => {
            chart.destroy()
        })
            .not.toThrow()
    })
})

it('Should stop an in-flight readiness wait when destroyed', async () => {
    let resolve: (image: CanvasImageSource) => void = () => {
        noop()
    }

    const loadImage = () => new Promise<CanvasImageSource>(done => resolve = done)
    const canvas = createMockCanvas()
    const chart = createChart(canvas, createOptions(
        ChartType.HeatMap,
        heatMapData('https://example.com/pending.png'),
        { loadImage },
    ))
    const ready = chart.whenReady()
    const callsBeforeDestroy = drawCalls(canvas)

    chart.destroy()

    await expect(ready)
        .resolves.toBeUndefined()

    resolve(createImage() as unknown as CanvasImageSource)
    await Promise.resolve()

    expect(drawCalls(canvas))
        .toBe(callsBeforeDestroy)
})

describe('Normalizing static mode', () => {
    it('Should disable tooltip, interactions and menu in static mode', () => {
        const settings = normalize({
            type: ChartType.Pie,
            data: PIE,
            staticMode: true,
            enableTooltip: true,
        } as unknown as ChartOptions)

        expect(settings.staticMode)
            .toBe(true)
        expect(settings.enableTooltip)
            .toBe(false)
        expect(settings.disableInteractions)
            .toBe(true)
        expect(settings.disableMenu)
            .toBe(true)
    })

    it('Should keep tooltips and interactions under reduced motion', () => {
        Object.assign(globalThis, { matchMedia: () => ({ matches: true }) })

        const settings = normalize({
            type: ChartType.Pie,
            data: PIE,
            enableTooltip: true,
        } as unknown as ChartOptions)

        expect(settings.staticMode)
            .toBe(true)
        expect(settings.enableTooltip)
            .toBe(true)
        expect(settings.disableInteractions)
            .toBeFalsy()
        expect(settings.disableMenu)
            .toBeFalsy()
    })
})