import { stringWidth } from '@/helpers/Text'
import { CanvasTextMeasurer } from '@/helpers/TextContext'
import TextContext from '@/helpers/TextContext'

const createContext = (fontFamily = 'Arial') => {
    const measureText = jest.fn((text: string) => ({ width: text.length * 50 }))
    const canvasContext = { font: '', measureText }
    const canvasFactory = jest.fn(() => ({
        getContext: () => canvasContext,
    } as unknown as HTMLCanvasElement))
    const textContext = new TextContext(undefined, undefined, fontFamily, new CanvasTextMeasurer(canvasFactory))

    return { textContext, canvasContext, measureText, canvasFactory }
}

describe('Calculating string width', () => {
    it('Should calculate undefined string without measuring', () => {
        const { textContext, measureText } = createContext()

        expect(stringWidth(undefined, 14, textContext))
            .toBe(0)
        expect(measureText)
            .not.toHaveBeenCalled()
    })

    it('Should calculate normal string with a deterministic Canvas measurer', () => {
        const { textContext } = createContext()

        expect(stringWidth('Test string', 14, textContext))
            .toBeCloseTo(77, 5)
    })

    it('Should scale and cache measurements', () => {
        const { textContext, measureText } = createContext()

        expect(stringWidth('Test string', 20, textContext))
            .toBeCloseTo(110, 5)
        expect(stringWidth('Test string', 14, textContext))
            .toBeCloseTo(77, 5)
        expect(measureText)
            .toHaveBeenCalledTimes(1)
    })

    it('Should prune the measurement cache when it is full', () => {
        const { textContext, measureText } = createContext()

        stringWidth('first', 14, textContext)

        for (let i = 0; i < 10001; i++) {
            stringWidth(`text ${ String(i) }`, 14, textContext)
        }

        stringWidth('first', 14, textContext)

        expect(measureText.mock.calls.filter(call => call[0] === 'first'))
            .toHaveLength(2)
    })

    it('Should keep measurements and fonts isolated per chart', () => {
        const first = createContext('Georgia')
        const second = createContext('Inter')

        stringWidth('first', 14, first.textContext)
        stringWidth('first', 14, second.textContext)

        expect([first.canvasContext.font, second.canvasContext.font, first.measureText, second.measureText])
            .toEqual([
                '100px Georgia',
                '100px Inter',
                expect.objectContaining({ mock: expect.objectContaining({ calls: [['first']] }) }),
                expect.objectContaining({ mock: expect.objectContaining({ calls: [['first']] }) }),
            ])
        expect(first.measureText)
            .not.toBe(second.measureText)
    })
})