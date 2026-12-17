import RectangleGradient from '@/helpers/RectangleGradient'

import { gradientContext } from './RectangleGradientTestData'

const COLOR = '#336699'

describe('Restoring rectangle gradient', () => {
    it('Should not restore context after applying a canvas gradient', () => {
        const { ctx, canvas } = gradientContext()
        const gradient = new RectangleGradient()

        gradient.apply(canvas, COLOR, 10, 40)
        gradient.restore(canvas)

        expect(ctx.restore)
            .not.toHaveBeenCalled()
    })

    it('Should not restore context after repeated canvas gradients', () => {
        const { ctx, canvas } = gradientContext()
        const gradient = new RectangleGradient()

        gradient.apply(canvas, COLOR, 10, 40)
        gradient.restore(canvas)
        gradient.apply(canvas, COLOR, 10, 40)
        gradient.restore(canvas)

        expect(ctx.restore)
            .not.toHaveBeenCalled()
    })

    it('Should remain a no-op when called more than once', () => {
        const { ctx, canvas } = gradientContext()
        const gradient = new RectangleGradient()

        gradient.apply(canvas, COLOR, 10, 40)
        gradient.restore(canvas)
        gradient.restore(canvas)

        expect(ctx.restore)
            .not.toHaveBeenCalled()
    })

    it('Should do nothing before apply', () => {
        const { ctx, canvas } = gradientContext()

        new RectangleGradient().restore(canvas)

        expect(ctx.restore)
            .not.toHaveBeenCalled()
    })
})