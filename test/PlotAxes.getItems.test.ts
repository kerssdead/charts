import PlotAxes from '@/render/plot/PlotAxes'
import { PlotType } from '@/static/Enums'
import { LIGHT_THEME } from '@/Theme'
import type PlotData from '@/types/data/PlotData'
import RenderItemLine from '@/types/RenderItemLine'
import RenderItemText from '@/types/RenderItemText'

import { buildItems, createPlot, createSeries, UNITS } from './PlotTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

const getAxes = (data: Partial<PlotData> = {}) => {
    const plot = createPlot([createSeries(PlotType.Line, [10, 40])], data)

    const axes = new PlotAxes(plot.data, UNITS, plot.layout, LIGHT_THEME)

    return buildItems(axes.getItems())
}

describe('Getting plot axes', () => {
    it('Should draw labels before lines', () => {
        const items = getAxes()
        const firstLine = items.findIndex(item => item.shape instanceof RenderItemLine)

        expect(firstLine)
            .toBeGreaterThan(0)
        expect(items.slice(0, firstLine).every(item => item.shape instanceof RenderItemText))
            .toBe(true)
        expect(items.slice(firstLine).every(item => item.shape instanceof RenderItemLine))
            .toBe(true)
    })

    it('Should draw nothing for simple chart', () => {
        expect(getAxes({ simple: true }))
            .toEqual([])
    })
})