import HeadlessHost from '@/renderer/HeadlessHost'
import type ChartSettings from '@/types/ChartSettings'

function createCanvas(width = 0, height = 0) {
    return { width, height } as HTMLCanvasElement
}

function settings(values: Partial<ChartSettings> = {}) {
    return values as ChartSettings
}

beforeEach(() => {
    delete (globalThis as Record<string, unknown>).window
})

describe('Creating a headless host', () => {
    it('Should size the canvas in device pixels', () => {
        const canvas = createCanvas()
        const host = new HeadlessHost(canvas, settings({ width: 800, height: 400, pixelRatio: 2 }))

        expect(canvas.width)
            .toBe(1600)
        expect(canvas.height)
            .toBe(800)
        expect(host.size)
            .toEqual({ width: 800, height: 400 })
        expect(host.ratio)
            .toBe(2)
    })

    it('Should parse css pixel strings', () => {
        const canvas = createCanvas()
        const host = new HeadlessHost(canvas, settings({ width: '600px', height: '300px' }))

        expect(host.size)
            .toEqual({ width: 600, height: 300 })
        expect(canvas.width)
            .toBe(600)
        expect(canvas.height)
            .toBe(300)
    })

    it('Should fall back to the canvas size without changing it', () => {
        const canvas = createCanvas(320, 160)
        const host = new HeadlessHost(canvas, settings({ pixelRatio: 2 }))

        expect(host.size)
            .toEqual({ width: 160, height: 80 })
        expect(canvas.width)
            .toBe(320)
        expect(canvas.height)
            .toBe(160)
    })

    it('Should default the ratio to one without a window', () => {
        expect(typeof window)
            .toBe('undefined')

        const canvas = createCanvas(100, 50)
        const host = new HeadlessHost(canvas, settings())

        expect(host.ratio)
            .toBe(1)
        expect(host.size)
            .toEqual({ width: 100, height: 50 })
        expect(canvas.width)
            .toBe(100)
        expect(canvas.height)
            .toBe(50)
    })
})

describe('Updating a headless host', () => {
    it('Should recalculate the size, ratio and canvas pixels', () => {
        const canvas = createCanvas()
        const host = new HeadlessHost(canvas, settings({ width: 100, height: 50 }))

        host.update(settings({ width: '300px', height: 150, pixelRatio: 3 }))

        expect(host.size)
            .toEqual({ width: 300, height: 150 })
        expect(host.ratio)
            .toBe(3)
        expect(canvas.width)
            .toBe(900)
        expect(canvas.height)
            .toBe(450)
    })

    it('Should destroy without throwing', () => {
        const host = new HeadlessHost(createCanvas(), settings({ width: 10, height: 10 }))

        expect(() => {
            host.destroy()
        })
            .not.toThrow()
    })
})