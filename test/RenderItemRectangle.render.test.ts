import { Axis, FadeEdge, HorizontalAlignment, VerticalAlignment } from '@/static/Enums'
import CanvasWindow from '@/types/CanvasWindow'
import RenderItem from '@/types/RenderItem'
import RenderItemRectangle from '@/types/RenderItemRectangle'

import { paint } from './CanvasItemPaintersTestData'

const WINDOW = new CanvasWindow(500, 500)

const context = () => ({
    lineWidth: 1,
    fillStyle: '',
    strokeStyle: '',
    save: jest.fn(),
    restore: jest.fn(),
    translate: jest.fn(),
    scale: jest.fn(),
    roundRect: jest.fn(),
    rect: jest.fn(),
    fill: jest.fn(),
    stroke: jest.fn(),
    beginPath: jest.fn(),
    clip: jest.fn(),
    createLinearGradient: jest.fn(() => ({ addColorStop: jest.fn() })),
})

const render = (height: number, isGradient = true) => {
    const ctx = context()
    const shape = new RenderItemRectangle()
    const item = new RenderItem(shape)

    item.color = '#336699'
    item.gradientBounds = {
        top: Math.min(200, 200 + height / 10),
        bottom: Math.max(200, 200 + height / 10),
    }
    shape.isFill = true
    shape.isGradient = isGradient
    shape.absolute = { x: 1000, y: 2000, width: 500, height }
    shape.align = { x: HorizontalAlignment.Left, y: VerticalAlignment.Top }
    shape.adjust(WINDOW)
    paint(ctx, item)

    return ctx
}

describe('Rendering rectangle', () => {
    it('Should create gradient over positive rectangle bounds', () => {
        const ctx = render(1000)

        expect([
            ctx.createLinearGradient.mock.calls[0],
            ctx.translate.mock.calls,
            ctx.scale.mock.calls,
            ctx.lineWidth,
        ])
            .toEqual([[0, 200, 0, 300], [], [], 1])
    })

    it('Should create gradient over sorted bounds for negative height', () => {
        const ctx = render(-1000)

        expect(ctx.createLinearGradient.mock.calls[0])
            .toEqual([0, 100, 0, 200])
    })

    it('Should reuse gradient between frames', () => {
        const ctx = context()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)

        item.color = '#123456'
        item.gradientBounds = { top: 0, bottom: 500 }
        shape.isGradient = true

        for (const height of [1000, 500, 250]) {
            shape.absolute = { x: 1000, y: 2000, width: 500, height }
            shape.adjust(WINDOW)
            paint(ctx, item)
        }

        expect(ctx.createLinearGradient)
            .toHaveBeenCalledTimes(1)
    })

    it('Should rebuild gradient when the color or range changes', () => {
        const ctx = context()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)

        item.color = '#123456'
        item.gradientBounds = { top: 0, bottom: 500 }
        shape.isGradient = true
        shape.absolute = { x: 1000, y: 2000, width: 500, height: 1000 }
        shape.adjust(WINDOW)
        paint(ctx, item)

        item.gradientBounds = { top: 10, bottom: 510 }
        paint(ctx, item)
        item.color = '#654321'
        paint(ctx, item)

        expect(ctx.createLinearGradient.mock.calls)
            .toEqual([[0, 0, 0, 500], [0, 10, 0, 510], [0, 10, 0, 510]])
    })

    it('Should keep gradients independent between rectangles', () => {
        const ctx = context()
        const items = [new RenderItemRectangle(), new RenderItemRectangle()].map(shape => {
            const item = new RenderItem(shape)

            item.color = '#123456'
            item.gradientBounds = { top: 0, bottom: 500 }
            shape.isGradient = true
            shape.absolute = { x: 1000, y: 2000, width: 500, height: 1000 }
            shape.adjust(WINDOW)

            return item
        })

        items.forEach(item => {
            paint(ctx, item)
        })

        expect(ctx.createLinearGradient)
            .toHaveBeenCalledTimes(2)
    })

    it('Should draw an unchanged rectangle without transform on the next frame', () => {
        const ctx = context()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)

        item.color = '#336699'
        item.gradientBounds = { top: 0, bottom: 500 }
        shape.isGradient = true
        shape.absolute = { x: 1000, y: 2000, width: 500, height: 1000 }
        shape.align = { x: HorizontalAlignment.Left, y: VerticalAlignment.Top }
        shape.adjust(WINDOW)

        for (let frame = 0; frame < 2; frame++) {
            paint(ctx, item)
        }

        expect([
            ctx.save.mock.calls.length,
            ctx.restore.mock.calls.length,
            ctx.createLinearGradient.mock.calls.at(-1),
            ctx.fillStyle,
        ])
            .toEqual([0, 0, [0, 0, 0, 500], ctx.createLinearGradient.mock.results.at(-1)?.value])
    })

    it('Should grow height from origin while initializing', () => {
        const ctx = context()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)

        shape.absolute = { x: 1000, y: 2000, width: 500, height: 1000 }
        shape.align = { x: HorizontalAlignment.Left, y: VerticalAlignment.Top }
        shape.growAxis = Axis.Y
        shape.growOrigin = 3000
        item.animation.init = .5
        shape.adjust(WINDOW)
        paint(ctx, item)

        expect(ctx.roundRect.mock.calls[0].slice(0, 4))
            .toEqual([100, 250, 50, 50])
    })

    it('Should grow width from origin while initializing', () => {
        const ctx = context()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)

        shape.absolute = { x: 1000, y: 2000, width: 500, height: 1000 }
        shape.align = { x: HorizontalAlignment.Left, y: VerticalAlignment.Top }
        shape.growAxis = Axis.X
        shape.growOrigin = 0
        item.animation.init = .5
        shape.adjust(WINDOW)
        paint(ctx, item)

        expect(ctx.roundRect.mock.calls[0].slice(0, 4))
            .toEqual([50, 200, 25, 100])
    })

    it('Should not save or restore context for canvas gradient fill', () => {
        const ctx = render(1000)

        expect([ctx.save.mock.calls.length, ctx.restore.mock.calls.length])
            .toEqual([0, 0])
    })

    it('Should not transform context without gradient', () => {
        const ctx = render(1000, false)

        expect([ctx.save.mock.calls.length, ctx.translate.mock.calls.length, ctx.lineWidth])
            .toEqual([0, 0, 1])
    })

    it('Should skip gradient when item has no fill colour', () => {
        const ctx = context()
        const shape = new RenderItemRectangle()

        shape.isGradient = true
        shape.absolute = { x: 1000, y: 2000, width: 500, height: 1000 }
        shape.adjust(WINDOW)
        paint(ctx, new RenderItem(shape))

        expect([
            ctx.createLinearGradient.mock.calls.length,
            ctx.save.mock.calls.length,
            ctx.restore.mock.calls.length,
        ])
            .toEqual([0, 0, 0])
    })

    it('Should shrink the rectangle while initializing without a grow axis', () => {
        const ctx = context()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)

        shape.absolute = { x: 1000, y: 2000, width: 500, height: 1000 }
        shape.align = { x: HorizontalAlignment.Left, y: VerticalAlignment.Top }
        item.animation.init = .5
        shape.adjust(WINDOW)
        paint(ctx, item)

        expect(ctx.roundRect.mock.calls[0].slice(0, 4))
            .toEqual([100, 200, 25, 50])
    })

    it('Should clip the rectangle to its clip box', () => {
        const ctx = context()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)

        shape.absolute = { x: 1000, y: 2000, width: 500, height: 1000 }
        shape.align = { x: HorizontalAlignment.Left, y: VerticalAlignment.Top }
        shape.clip = { x: 100, y: 100, width: 2000, height: 2000, radius: 10 }
        shape.adjust(WINDOW)
        paint(ctx, item)

        expect(ctx.save)
            .toHaveBeenCalled()
        expect(ctx.roundRect)
            .toHaveBeenCalledWith(10, 10, 200, 200, 1)
        expect(ctx.clip)
            .toHaveBeenCalled()
        expect(ctx.beginPath)
            .toHaveBeenCalled()
        expect(ctx.restore)
            .toHaveBeenCalled()
    })

    it('Should skip the clip when the rectangle is inside its rounded clip box', () => {
        const ctx = context()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)

        shape.absolute = { x: 1000, y: 1000, width: 500, height: 500 }
        shape.align = { x: HorizontalAlignment.Left, y: VerticalAlignment.Top }
        shape.clip = { x: 100, y: 100, width: 2000, height: 2000, radius: 10 }
        shape.adjust(WINDOW)
        paint(ctx, item)

        expect([ctx.save.mock.calls.length, ctx.clip.mock.calls.length, ctx.restore.mock.calls.length])
            .toEqual([0, 0, 0])
    })

    it('Should fill a faded edge without stroking', () => {
        const ctx = context()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)

        item.color = '#ffffff'
        shape.isFill = true
        shape.fadeEdge = FadeEdge.Top
        shape.absolute = { x: 1000, y: 2000, width: 500, height: 1000 }
        shape.align = { x: HorizontalAlignment.Left, y: VerticalAlignment.Top }
        shape.adjust(WINDOW)
        paint(ctx, item)

        expect([ctx.createLinearGradient.mock.calls[0], ctx.fill.mock.calls.length, ctx.stroke.mock.calls.length])
            .toEqual([[0, 200, 0, 300], 1, 0])
    })
})