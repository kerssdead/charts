import PlotLabelSpacing from '@/render/plot/PlotLabelSpacing'
import Units from '@/helpers/Units'
import { stringWidth } from '@/helpers/Text'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font: number = 14) => (text?.length ?? 0) * font / 2
}))

const spacing = new PlotLabelSpacing(new Units({ x: 1, y: 1 }), 100, 5000)

describe('Clamping plot label', () => {
    it('Should keep label position inside bounds', () => {
        expect(spacing.clampLabel('abcd', 500))
            .toBe(500)
    })

    it('Should keep label right of left boundary', () => {
        expect(spacing.clampLabel('abcd', 0))
            .toBe(112)
    })

    it('Should keep label left of canvas edge', () => {
        expect(spacing.clampLabel('abcd', 5000))
            .toBe(4988)
    })

    it('Should clamp and truncate left labels beyond a narrow canvas', () => {
        const units = new Units({ x: 5000 / 240, y: 5000 / 240 })
        const labelSpacing = new PlotLabelSpacing(units, 0, 5000)
        const label = labelSpacing.clampLeftLabel('Long category name 1 here '.repeat(3), units.x(336))

        expect(units.toPxX(label.x))
            .toBeLessThanOrEqual(240)
        expect(label.text)
            .not.toBe('Long category name 1 here '.repeat(3))
        expect(stringWidth(label.text, 14))
            .toBeLessThanOrEqual(240)
    })
})
