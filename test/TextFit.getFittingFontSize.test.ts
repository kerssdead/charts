import { getFittingFontSize } from '@/helpers/TextFit'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

describe('Getting fitting font size', () => {
    it('Should scale font to fill available width', () => {
        expect(getFittingFontSize('abcd', 20, 16))
            .toBe(10)
    })

    it('Should not exceed max font size', () => {
        expect(getFittingFontSize('abcd', 100, 16))
            .toBe(16)
    })
})