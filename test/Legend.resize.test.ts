import { normalize } from '@/charts/Settings'
import ViewState from '@/charts/ViewState'
import Legend from '@/legend/Legend'
import { ChartType, LegendPlace } from '@/static/Enums'
import type ChartOptions from '@/types/ChartOptions'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string) => text.length * 10,
}))

globalThis.DOMRect = class {
    constructor(public x = 0, public y = 0, public width = 0, public height = 0) {
    }
} as unknown as typeof DOMRect

const legend = (legendPlace: LegendPlace, disableInteractions = true) => {
    const settings = normalize({
        type: ChartType.Pie,
        legendPlace,
        disableInteractions,
        enableLegend: true,
        data: { values: [1, 2, 3, 4, 5].map(index => ({ label: `Label ${ String(index) }`, value: index })) },
    } as unknown as ChartOptions)

    const viewState = new ViewState()

    viewState.apply(settings)

    return new Legend(settings, viewState)
}

describe('Resizing legend', () => {
    it('Should limit legend rows to a quarter of chart height', () => {
        const bottom = legend(LegendPlace.Bottom)

        bottom.resize(200, 400)

        expect(bottom.reservedPaddings.bottom)
            .toBe(100)
    })

    it('Should keep at least one legend row', () => {
        const bottom = legend(LegendPlace.Bottom)

        bottom.resize(200, 40)

        expect(bottom.reservedPaddings.bottom)
            .toBe(28)
    })

    it('Should use preferred width when it fits into a quarter of chart width', () => {
        const right = legend(LegendPlace.Right)

        right.resize(1000, 400)

        expect(right.reservedPaddings.right)
            .toBe(124)
    })

    it('Should limit legend width to a quarter of chart width', () => {
        const right = legend(LegendPlace.Right)

        right.resize(400, 400)

        expect(right.reservedPaddings.right)
            .toBe(100)
    })

    it('Should keep reset button width when a quarter of chart width is smaller', () => {
        const right = legend(LegendPlace.Right, false)

        right.resize(100, 400)

        expect(right.reservedPaddings.right)
            .toBe(86)
    })
})