import * as Color from '@/helpers/Color'
import { verticalGradient } from '@/render/canvas/CanvasUtilities'

describe('Caching gradient stops', () => {
    it('Should recompute stops after the shared cache is full', () => {
        const adjustColor = jest.spyOn(Color, 'adjustColor')
        const ctx = {
            createLinearGradient: () => ({ addColorStop: jest.fn() }),
        } as unknown as CanvasRenderingContext2D
        const color = '#abcdef'

        verticalGradient(ctx, color, 0, 100)

        for (let index = 0; index < 4096; index++) {
            verticalGradient(ctx, `#${ (0x100000 + index).toString(16).padStart(6, '0') }`, 0, 100)
        }

        verticalGradient(ctx, color, 0, 100)

        expect(adjustColor.mock.calls.filter(([value]) => value === color))
            .toHaveLength(4)

        adjustColor.mockRestore()
    })
})