import { short } from '@/helpers/Text'

describe('Getting short number', () => {
    it('Should use full format', () => {
        expect(short(1234.567, false, 'en-US'))
            .toBe('1,234.57')
    })

    it('Should use compact format when short', () => {
        expect(short(1234567, true, 'en-US'))
            .toBe('1.2M')
    })

    it('Should use compact format from 10^10', () => {
        expect(short(1.5e10, false, 'en-US'))
            .toBe('15B')
    })

    it('Should use compact format below 10^15', () => {
        expect(short(999e12, false, 'en-US'))
            .toBe('999T')
    })

    it('Should use scientific format from 10^15', () => {
        expect(short(1e15, false, 'en-US'))
            .toBe('1E15')
    })

    it('Should use scientific format for negative values', () => {
        expect(short(-2.5e20, true, 'en-US'))
            .toBe('-2.5E20')
    })

    it('Should follow the chart locale', () => {
        expect([short(1234.567, false, 'de'), short(1234567, true, 'de')])
            .toEqual(['1.234,57', '1,2\u00a0Mio.'])
    })
})