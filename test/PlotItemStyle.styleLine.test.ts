import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { getRenderItemLine } from '@/helpers/RenderItemShapes'
import { AnimationTiming, DEFAULT_LINE_WIDTH, Layer } from '@/static/constants/Index'
import { PlotType } from '@/static/Enums'
import { ItemFlag as f } from '@/static/ItemFlag'
import type PlotSeries from '@/types/PlotSeries'

import { buildItems, createPlot, createSeries } from './PlotTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

const styleLine = (all: PlotSeries[], series: PlotSeries, suffix: string) => {
    const { style } = createPlot(all)

    return buildItems((items: QueueItemsBuilder) => {
        style.styleLine(items.line(), series, suffix)
    })[0]
}

describe('Styling plot line', () => {
    it('Should key line by series id and suffix', () => {
        const series = createSeries(PlotType.Line, [1], { id: 'sales' })

        expect(styleLine([createSeries(PlotType.Column, [1]), series], series, 'line').key)
            .toBe('sales-line')
    })

    it('Should draw interactive line above data with series width and color', () => {
        const series = createSeries(PlotType.Line, [1], { width: 4 })
        const item = styleLine([series], series, 'line')

        expect((getRenderItemLine(item.shape)).width)
            .toBe(4)
        expect(item.color)
            .toBe(series.color)
        expect(item.layer)
            .toBe(Layer.Data + 2)
        expect(item.is(f.Interactive))
            .toBe(true)
        expect(item.animation.initDuration)
            .toBe(AnimationTiming.plotLineInit)
    })

    it('Should draw series without width with default line width', () => {
        const series = createSeries(PlotType.Line, [1], { width: undefined })

        expect((getRenderItemLine(styleLine([series], series, 'line').shape)).width)
            .toBe(DEFAULT_LINE_WIDTH)
    })

    it('Should group hover only with several enabled series', () => {
        const series = createSeries(PlotType.Line, [1], { id: 'sales' })

        expect(styleLine([series, createSeries(PlotType.Line, [1], { id: 'costs' })], series, 'line').hoverGroup)
            .toBe('sales')
        expect(styleLine([series], series, 'line').hoverGroup)
            .toBeNull()
    })

    it('Should draw area series below lines', () => {
        const area = createSeries(PlotType.Area, [1])
        const line = createSeries(PlotType.Line, [1])

        expect([styleLine([area, line], area, 'line').layer, styleLine([area, line], line, 'line').layer])
            .toEqual([Layer.Data + 1, Layer.Data + 2])
    })
})