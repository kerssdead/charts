import { getRenderItemText } from '@/helpers/RenderItemShapes'
import PlotTitles from '@/render/plot/PlotTitles'
import { PlotType } from '@/static/Enums'
import type PlotData from '@/types/data/PlotData'

import { buildItems, createPlot, createSeries, UNITS } from './PlotTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

const getTitles = (data: Partial<PlotData>, type = PlotType.Line) => {
    const plot = createPlot([createSeries(type, [1, 2])], data)

    return buildItems(new PlotTitles(plot.data, UNITS, plot.layout).getItems())
}

describe('Getting plot titles', () => {
    it('Should draw rotated left title at middle height', () => {
        const [title] = getTitles({ yTitle: 'Orders' })
        const text = getRenderItemText(title.shape)

        expect(title.key)
            .toBe('axis-title-left')
        expect(text.value)
            .toBe('Orders')
        expect(text.absolute)
            .toEqual({ x: 12, y: 2500 })
        expect(text.rotate)
            .toBe(Math.PI * 1.5)
    })

    it('Should draw bottom title at center', () => {
        const [title] = getTitles({ xTitle: 'Days' })
        const text = getRenderItemText(title.shape)

        expect(title.key)
            .toBe('axis-title-bottom')
        expect(text.value)
            .toBe('Days')
        expect(text.absolute)
            .toEqual({ x: 2500, y: 5000 - 13 })
    })

    it('Should swap titles for horizontal chart', () => {
        const titles = getTitles({ xTitle: 'Days', yTitle: 'Orders' }, PlotType.Bar)

        expect(titles.map(title => (getRenderItemText(title.shape)).value))
            .toEqual(['Days', 'Orders'])
    })

    it('Should draw nothing without titles', () => {
        expect(getTitles({}))
            .toEqual([])
    })

    it('Should draw nothing for simple chart', () => {
        expect(getTitles({ simple: true, xTitle: 'Days', yTitle: 'Orders' }))
            .toEqual([])
    })
})