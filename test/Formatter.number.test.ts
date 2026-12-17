import Formatter from '@/helpers/Formatter'
import { setLocalization } from '@/static/Localization'

describe('Getting formatted number', () => {
    afterEach(() => {
        setLocalization(undefined, undefined)
    })

    it('Number', () => {
        expect(Formatter.number(1000000))
            .toBe('1,000,000.00')
    })

    it('Undefined number', () => {
        expect(Formatter.number())
            .toBe('')
    })

    it('NaN number', () => {
        expect(Formatter.number(Number.NaN))
            .toBe('NaN')
    })

    it('String value', () => {
        expect(Formatter.number('text' as unknown as number))
            .toBe('text')
    })

    it('Should follow the chart locale', () => {
        setLocalization('de', undefined)

        expect(Formatter.number(1234.5))
            .toBe('1.234,50')
    })
})