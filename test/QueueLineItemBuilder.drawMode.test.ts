import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import type QueueLineItemBuilder from '@/builders/QueueLineItemBuilder'
import noop from '@/helpers/Noop'
import { getRenderItemLine } from '@/helpers/RenderItemShapes'
import { traceLinePath } from '@/render/canvas/CanvasLinePath'
import { LineDrawMode } from '@/static/Enums'
import type RenderItemLine from '@/types/RenderItemLine'

const STOPS = [{ x: 0, y: 0 }, { x: 10, y: 10 }]

const buildLine = (configure: (line: QueueLineItemBuilder) => void) => {
    return getRenderItemLine(QueueItemsBuilder.build(items => {
        configure(items.line())
    })[0].shape)
}

const curveCount = (line: RenderItemLine) => {
    const ctx = { moveTo: jest.fn(), lineTo: jest.fn(), bezierCurveTo: jest.fn() }

    line.pathTracer.updateCurve(STOPS)
    traceLinePath(
        ctx as unknown as CanvasRenderingContext2D,
        line.pathTracer,
        STOPS,
        STOPS.length,
        0,
        STOPS.length - 1,
    )

    return ctx.bezierCurveTo.mock.calls.length
}

describe('Building line draw mode', () => {
    it('Should draw curves in smooth mode', () => {
        expect(curveCount(buildLine(line => line.drawMode(LineDrawMode.Smooth))))
            .toBe(1)
    })

    it('Should draw straight in straight mode', () => {
        expect(curveCount(buildLine(line => line.drawMode(LineDrawMode.Straight))))
            .toBe(0)
    })

    it('Should draw straight without a mode', () => {
        expect(curveCount(buildLine(line => line.drawMode())))
            .toBe(0)
    })

    it('Should draw straight by default', () => {
        expect(curveCount(buildLine(() => {
            noop()
        })))
            .toBe(0)
    })
})