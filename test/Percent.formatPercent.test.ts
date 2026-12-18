import { formatPercent } from '@/helpers/Percent'

describe('Formatting percent', () => {
    it('Should format a ratio as percent', () => {
        expect(formatPercent(.5, 0, 1, 'en-US'))
            .toBe('50%')
    })

    it('Should keep one fractional digit and drop trailing zeros by default', () => {
        expect([formatPercent(.1234, 0, 1, 'en-US'), formatPercent(.12, 0, 1, 'en-US'), formatPercent(1 / 3, 0, 1, 'en-US')])
            .toEqual(['12.3%', '12%', '33.3%'])
    })

    it('Should use given fraction digits', () => {
        expect([formatPercent(.25, 2, 2, 'en-US'), formatPercent(.2512, 0, 0, 'en-US')])
            .toEqual(['25.00%', '25%'])
    })

    it('Should format zero and over one hundred percent', () => {
        expect([formatPercent(0, 0, 1, 'en-US'), formatPercent(1.5, 0, 1, 'en-US')])
            .toEqual(['0%', '150%'])
    })

    it('Should follow the locale conventions', () => {
        expect(formatPercent(.125, undefined, undefined, 'de'))
            .toBe('12,5 %')
    })

    it('Should switch format when locale changes back', () => {
        expect([formatPercent(.125, undefined, undefined, 'de'), formatPercent(.125, undefined, undefined, 'en-US')])
            .toEqual(['12,5 %', '12.5%'])
    })
})