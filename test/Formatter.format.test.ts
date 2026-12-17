import Formatter from '@/helpers/Formatter'
import { PlotAxisType } from '@/static/Enums'
import { setLocalization } from '@/static/Localization'

describe('Getting formatted values', () => {
    afterEach(() => {
        setLocalization(undefined, undefined)
    })

    it('Number', () => {
        expect(Formatter.format(1000, PlotAxisType.Number))
            .toBe('1,000.00')
    })

    it('Date', () => {
        expect(Formatter.format(new Date('2010-01-10'), PlotAxisType.Date))
            .toBe('1/10/2010')
    })

    it('Text', () => {
        expect(Formatter.format('string', PlotAxisType.Text))
            .toBe('string')
    })

    it('Number with prefix', () => {
        expect(Formatter.format(2000, PlotAxisType.Number, ' $'))
            .toBe('2,000.00 $')
    })

    it('Date with prefix', () => {
        expect(Formatter.format(new Date('2010-01-10'), PlotAxisType.Date, ' day'))
            .toBe('1/10/2010 day')
    })

    it('Text with prefix', () => {
        expect(Formatter.format('Title', PlotAxisType.Text, '.'))
            .toBe('Title.')
    })

    it('Undefined text', () => {
        expect(Formatter.format(undefined, PlotAxisType.Text))
            .toBe('')
    })

    it('Not a number as text', () => {
        expect(Formatter.format('Test string', PlotAxisType.Number))
            .toBe('Test string')
    })

    it('Missing date', () => {
        expect(Formatter.format(undefined, PlotAxisType.Date))
            .toBe(new Date('').toLocaleDateString())
    })

    it('Should format date with the chart locale', () => {
        setLocalization('de', undefined)

        expect(Formatter.format(new Date(2010, 0, 10), PlotAxisType.Date))
            .toBe('10.1.2010')
    })
})