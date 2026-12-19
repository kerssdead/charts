import LinePathTracer from '@/helpers/LinePathTracer'
import { traceLinePath } from '@/render/canvas/CanvasLinePath'
import { LineDrawMode } from '@/static/Enums'
import CanvasWindow from '@/types/CanvasWindow'
import RenderItemLine from '@/types/RenderItemLine'

const WINDOW = new CanvasWindow(500, 500)

const curveEnds = (shape: RenderItemLine) => {
    const ctx = { moveTo: jest.fn(), lineTo: jest.fn(), bezierCurveTo: jest.fn() }

    traceLinePath(
        ctx as unknown as CanvasRenderingContext2D,
        shape.pathTracer,
        shape.canvas,
        shape.canvas.length,
        0,
        shape.canvas.length - 1,
    )

    return ctx.bezierCurveTo.mock.calls.map(call => ({ x: call[4], y: call[5] }))
}

const smoothLine = () => {
    const shape = new RenderItemLine()

    shape.pathTracer = new LinePathTracer(LineDrawMode.Smooth)
    shape.absolute = [{ x: 0, y: 0 }, { x: 1000, y: 2000 }, { x: 2000, y: 1000 }]

    return shape
}

const denseLine = (count: number) => {
    const shape = new RenderItemLine()
    const source = Array.from({ length: count }, (_, index) => ({
        x: index * 5000 / (count - 1),
        y: index % 2 ? 1000 : 4000,
    }))

    shape.absolute = source

    return { shape, source }
}

const drawStops = (shape: RenderItemLine) => (shape as unknown as { drawCanvas: typeof shape.canvas }).drawCanvas

describe('Adjusting line to window', () => {
    it('Should build smooth curve through canvas stops', () => {
        const shape = smoothLine()

        shape.adjust(WINDOW)

        expect(curveEnds(shape))
            .toEqual(shape.canvas.slice(1))
    })

    it('Should follow morphing stops with smooth curve', () => {
        const shape = smoothLine()

        shape.from = shape.absolute.map(stop => ({ x: stop.x, y: 0 }))
        shape.adjust(WINDOW, 0.5)

        const middle = curveEnds(shape)

        shape.adjust(WINDOW, 1)

        expect([middle[0].y === curveEnds(shape)[0].y, curveEnds(shape)])
            .toEqual([false, shape.canvas.slice(1)])
    })

    it('Should keep canvas stops while the window and morph stay the same', () => {
        const shape = smoothLine()
        const mapX = jest.spyOn(WINDOW, 'mapX')

        shape.adjust(WINDOW)

        const calls = mapX.mock.calls.length

        shape.adjust(WINDOW)

        expect(mapX)
            .toHaveBeenCalledTimes(calls)

        mapX.mockRestore()
    })

    it('Should reduce dense sorted-X paths while keeping source and canvas stops', () => {
        const { shape, source } = denseLine(10000)

        shape.adjust(WINDOW)

        expect(drawStops(shape).length)
            .toBeLessThan(source.length)
        expect(shape.canvas)
            .toHaveLength(source.length)
        expect(shape.absolute)
            .toEqual(source)
    })

    it('Should keep clipped stops when adjusting a panel window', () => {
        const window = new CanvasWindow(0, 0)
        const shape = new RenderItemLine()

        window.x = 40
        window.width = 500
        window.height = 500
        shape.absolute = Array.from({ length: 7 }, (_, index) => ({ x: index * 5000 / 6, y: index * 500 }))
        shape.clip = { x: 0, y: 0, width: 5000, height: 5000 }
        shape.adjust(window)

        expect(drawStops(shape))
            .toEqual(shape.canvas)
        expect(drawStops(shape))
            .not.toHaveLength(0)
    })

    it('Should retain first, minimum, maximum, and last stops in each pixel bucket', () => {
        const window = new CanvasWindow(100, 100)
        const shape = new RenderItemLine()
        const firstBucket = [
            { x: 0, y: 2000 },
            { x: 1, y: 1000 },
            { x: 2, y: 3500 },
            { x: 3, y: 4000 },
            { x: 4, y: 0 },
            { x: 5, y: 3000 },
        ]
        const rest = Array.from({ length: 494 }, (_, index) => ({
            x: 25 + index * 4975 / 493,
            y: 2000,
        }))

        shape.absolute = [...firstBucket, ...rest]
        shape.adjust(window)

        expect(drawStops(shape).filter(stop => Math.floor(stop.x) === 0).map(stop => stop.y))
            .toEqual([40, 80, 0, 60])
    })

    it('Should rebuild the reduced screen-space path after zooming', () => {
        const { shape, source } = denseLine(10000)
        const window = new CanvasWindow(500, 500)

        shape.adjust(window)

        const initialDrawStops = drawStops(shape)

        window.zoom(.5, { x: window.width / 2, y: window.height / 2 })
        shape.adjust(window)

        expect(drawStops(shape))
            .not.toEqual(initialDrawStops)

        const zoomedDrawStops = drawStops(shape)

        window.fit(0, 0, 1000, 500)
        shape.adjust(window)

        expect(drawStops(shape))
            .not.toEqual(zoomedDrawStops)
        expect(shape.canvas)
            .toHaveLength(source.length)
        expect(shape.absolute)
            .toEqual(source)
    })

    it('Should rebuild canvas stops after leaving to the axis', () => {
        const shape = smoothLine()

        shape.adjust(WINDOW)
        shape.leaveToAxis(0, 1)
        shape.adjust(WINDOW)

        expect(shape.canvas.map(stop => stop.y))
            .toEqual(shape.canvas.map(() => WINDOW.mapY(0)))
    })
})