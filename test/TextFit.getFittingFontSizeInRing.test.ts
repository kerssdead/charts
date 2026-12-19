import { getFittingFontSizeInRing } from '@/helpers/TextFit'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

describe('Getting fitting font size in ring', () => {
    it('Should fit text into the share of the inner diameter', () => {
        expect(getFittingFontSizeInRing('abcd', { radius: 50, innerRadiusRatio: .5 }, {
            widthRatio: .4,
            maxFontSize: 100,
        }))
            .toBe(10)
    })

    it('Should not exceed max font size', () => {
        expect(getFittingFontSizeInRing('abcd', { radius: 50, innerRadiusRatio: .5 }, {
            widthRatio: .4,
            maxFontSize: 8,
        }))
            .toBe(8)
    })

    it('Should give zero size for a ring without hole', () => {
        expect(getFittingFontSizeInRing('abcd', { radius: 50, innerRadiusRatio: 0 }, {
            widthRatio: .4,
            maxFontSize: 16,
        }))
            .toBe(0)
    })
})