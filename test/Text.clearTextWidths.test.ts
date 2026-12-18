import { clearTextWidths, stringWidth } from '@/helpers/Text'
import { CanvasTextMeasurer } from '@/helpers/TextContext'
import TextContext from '@/helpers/TextContext'

describe('Clearing text widths', () => {
    const measureText = jest.fn((text: string) => ({ width: text.length * 50 }))

    it('Should measure cached text again', () => {
        const context = new TextContext(undefined, undefined, undefined, new CanvasTextMeasurer(() => ({
            getContext: () => ({ font: '', measureText }),
        } as unknown as HTMLCanvasElement)))

        stringWidth('cached', 14, context)
        stringWidth('cached', 14, context)

        expect(measureText)
            .toHaveBeenCalledTimes(1)

        clearTextWidths(context)
        stringWidth('cached', 14, context)

        expect(measureText)
            .toHaveBeenCalledTimes(2)
    })
})