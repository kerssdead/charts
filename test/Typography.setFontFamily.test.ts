import { normalizeFontFamily, SYSTEM_FONT_FAMILY } from '@/static/Typography'

describe('Normalizing font families', () => {
    it('Should use the system font stack by default', () => {
        expect(normalizeFontFamily())
            .toBe(SYSTEM_FONT_FAMILY)
    })

    it('Should use the given font family', () => {
        expect(normalizeFontFamily('"Helvetica Neue", Arial'))
            .toBe('"Helvetica Neue", Arial')
    })

    it('Should trim the font family', () => {
        expect(normalizeFontFamily('  Georgia  '))
            .toBe('Georgia')
    })

    it('Should fall back to the system font stack for empty values', () => {
        expect(normalizeFontFamily('   '))
            .toBe(SYSTEM_FONT_FAMILY)
    })
})