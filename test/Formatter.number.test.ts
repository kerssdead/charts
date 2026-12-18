import Formatter from '@/helpers/Formatter'

describe('Getting formatted number', () => {
    it('Number', () => {
        expect(Formatter.number(1000000, undefined, 'en-US'))
            .toBe('1,000,000.00')
    })

    it('Undefined number', () => {
        expect(Formatter.number())
            .toBe('')
    })

    it('NaN number', () => {
        expect(Formatter.number(Number.NaN, undefined, 'en-US'))
            .toBe('NaN')
    })

    it('String value', () => {
        expect(Formatter.number('text' as unknown as number))
            .toBe('text')
    })

    it('Should follow the chart locale', () => {
        expect(Formatter.number(1234.5, undefined, 'de'))
            .toBe('1.234,50')
    })
})