import LinePathTracer from '@/helpers/LinePathTracer'
import CanvasLinePainter from '@/render/canvas/CanvasLinePainter'
import { strokeLinePath } from '@/render/canvas/CanvasLinePath'
import CanvasWindow from '@/types/CanvasWindow'
import RenderItem from '@/types/RenderItem'
import RenderItemLine from '@/types/RenderItemLine'

interface Style {
    globalAlpha?: number
    strokeStyle?: unknown
}

const STOPS = Array.from({ length: 41 }, (_, x) => ({ x, y: 0 }))

const context = ({ globalAlpha = 1, strokeStyle = '#ff0000' }: Style = {}) => ({
    globalAlpha,
    strokeStyle,
    beginPath: jest.fn(),
    setLineDash: jest.fn(),
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    bezierCurveTo: jest.fn(),
    stroke: jest.fn(),
})

const stroke = (lastPointIndex: number, style: Style = {}) => {
    const ctx = context(style)
    const tracer = new LinePathTracer()

    tracer.updateCurve(STOPS)
    strokeLinePath(
        ctx as unknown as CanvasRenderingContext2D,
        tracer,
        STOPS,
        STOPS.length,
        lastPointIndex,
    )

    return ctx
}

describe('Stroking line paths', () => {
    it('Should stroke a short line as a whole path', () => {
        const ctx = stroke(16)

        expect([ctx.moveTo.mock.calls, ctx.stroke.mock.calls.length])
            .toEqual([[[0, 0]], 1])
    })

    it('Should stroke long opaque lines in overlapping pieces', () => {
        const ctx = stroke(40)

        expect([ctx.moveTo.mock.calls, ctx.beginPath.mock.calls.length, ctx.stroke.mock.calls.length])
            .toEqual([[[0, 0], [15, 0], [31, 0]], 3, 3])
        expect(ctx.lineTo.mock.calls.map(([x]) => x))
            .toEqual([...Array.from({ length: 16 }, (_, index) => index + 1),
                ...Array.from({ length: 17 }, (_, index) => index + 16),
                ...Array.from({ length: 9 }, (_, index) => index + 32)])
    })

    it('Should stroke translucent lines as a whole path', () => {
        const ctx = stroke(40, { globalAlpha: .5 })

        expect([ctx.beginPath.mock.calls.length, ctx.moveTo.mock.calls.length, ctx.stroke.mock.calls.length])
            .toEqual([0, 1, 1])
    })

    it('Should keep translucent colors and gradients in one path', () => {
        for (const strokeStyle of ['rgba(255, 0, 0, 0.5)', {}]) {
            const ctx = stroke(40, { strokeStyle })

            expect([ctx.beginPath.mock.calls.length, ctx.moveTo.mock.calls.length, ctx.stroke.mock.calls.length])
                .toEqual([0, 1, 1])
        }
    })

    it('Should stroke long dashed lines in overlapping pieces', () => {
        const ctx = context()
        const shape = new RenderItemLine()
        const item = new RenderItem(shape)

        shape.absolute = STOPS.map(({ x }) => ({ x, y: 1 }))
        shape.dash = [4, 2]
        shape.adjust(new CanvasWindow(100, 100))
        const bounds = shape.getBounds()

        if (bounds === null) {
            throw new Error('Expected line bounds')
        }

        new CanvasLinePainter(() => null as unknown as HTMLCanvasElement).render(
            ctx as unknown as CanvasRenderingContext2D,
            item,
            shape,
            bounds,
        )

        expect([ctx.setLineDash.mock.calls, ctx.moveTo.mock.calls.length, ctx.stroke.mock.calls.length])
            .toEqual([[[[4, 2]]], 3, 3])
    })
})