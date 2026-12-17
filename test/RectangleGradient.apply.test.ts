import RectangleGradient from '@/helpers/RectangleGradient'

import { gradientContext } from './RectangleGradientTestData'

const COLOR = '#336699'

describe('Applying rectangle gradient', () => {
    it('Should create a canvas gradient over the rectangle bounds', () => {
        const { ctx, canvas, createLinearGradient } = gradientContext()

        new RectangleGradient().apply(canvas, COLOR, 10, 40)

        expect([
            ctx.save.mock.calls.length,
            ctx.translate.mock.calls,
            ctx.scale.mock.calls,
            ctx.lineWidth,
            createLinearGradient.mock.calls,
        ])
            .toEqual([0, [], [], 1, [[0, 10, 0, 50]]])
    })

    it('Should use sorted bounds for negative height', () => {
        const { canvas, createLinearGradient } = gradientContext()

        new RectangleGradient().apply(canvas, COLOR, 50, -40)

        expect(createLinearGradient.mock.calls)
            .toEqual([[0, 10, 0, 50]])
    })

    it('Should use canvas gradient without transform when rectangle is unchanged', () => {
        const { ctx, canvas, createLinearGradient } = gradientContext()
        const gradient = new RectangleGradient()

        gradient.apply(canvas, COLOR, 10, 40)
        const stableGradient = ctx.fillStyle
        gradient.restore(canvas)
        ctx.save.mockClear()
        createLinearGradient.mockClear()

        gradient.apply(canvas, COLOR, 10, 40)

        expect([ctx.save.mock.calls.length, createLinearGradient.mock.calls, ctx.fillStyle, ctx.strokeStyle])
            .toEqual([0, [], stableGradient, stableGradient])
    })

    it('Should reuse canvas gradient while rectangle stays unchanged', () => {
        const { canvas, createLinearGradient } = gradientContext()
        const gradient = new RectangleGradient()

        for (let i = 0; i < 4; i++) {
            gradient.apply(canvas, COLOR, 10, 40)
        }

        expect(createLinearGradient.mock.calls)
            .toEqual([[0, 10, 0, 50]])
    })

    it('Should rebuild the canvas gradient when the rectangle changes', () => {
        const { ctx, canvas } = gradientContext()
        const gradient = new RectangleGradient()

        gradient.apply(canvas, COLOR, 10, 40)
        gradient.apply(canvas, COLOR, 10, 40)
        gradient.apply(canvas, COLOR, 10, 45)

        expect(ctx.createLinearGradient.mock.calls)
            .toEqual([[0, 10, 0, 50], [0, 10, 0, 55]])
    })

    it('Should rebuild the canvas gradient when the color changes', () => {
        const { ctx, canvas } = gradientContext()
        const gradient = new RectangleGradient()

        gradient.apply(canvas, COLOR, 10, 40)
        gradient.apply(canvas, COLOR, 10, 40)
        gradient.apply(canvas, '#996633', 10, 40)

        expect(ctx.createLinearGradient)
            .toHaveBeenCalledTimes(2)
    })
})