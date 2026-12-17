import { getRenderItemRectangle } from '@/helpers/RenderItemShapes'
import { getColumnGroups } from '@/render/plot/PlotColumnGroups'
import PlotColumnItems from '@/render/plot/PlotColumnItems'
import { PlotScaleType, PlotType } from '@/static/Enums'
import type PlotData from '@/types/data/PlotData'
import type PlotSeries from '@/types/PlotSeries'
import RenderItemRectangle from '@/types/RenderItemRectangle'

import { buildItems, createPlot, createSeries } from './PlotTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

const getColumns = (all: PlotSeries[], series: PlotSeries, data: Partial<PlotData> = {}) => {
    const plot = createPlot(all, data)
    const columns = new PlotColumnItems(
        plot.layout,
        plot.style,
        plot.seriesGroups,
        getColumnGroups(plot.seriesGroups.enabledSeries),
    )

    const items = buildItems(columns.getItems(series))

    return {
        ...plot,
        rects: items
            .filter(item => item.shape instanceof RenderItemRectangle && !(item.key ?? '').includes('-cap-'))
            .map(item => getRenderItemRectangle(item.shape)),
        marks: items.filter(item => (item.key ?? '').includes('-cap-')),
    }
}

describe('Getting plot column items', () => {
    it('Should grow columns from baseline by value', () => {
        const series = createSeries(PlotType.Column, [10, 40])
        const { layout, rects } = getColumns([series], series)
        const { baseline, valueScale } = layout.vertical

        rects.forEach((rect, i) => {
            expect(rect.absolute.y)
                .toBe(baseline)
            expect(rect.absolute.height)
                .toBe(baseline - valueScale.getCoordinate(series.values[i].y as number))
        })
    })

    it('Should fill whole slot with single column', () => {
        const series = createSeries(PlotType.Column, [10, 40])
        const { layout, rects } = getColumns([series], series)
        const { categoryScale } = layout.vertical

        expect(rects[1].absolute.width)
            .toBe(categoryScale.step)
        expect(rects[1].absolute.x)
            .toBe(categoryScale.getSlotCenter(1))
    })

    it('Should place columns of several series side by side', () => {
        const first = createSeries(PlotType.Column, [10])
        const second = createSeries(PlotType.Column, [20])
        const { layout } = getColumns([first, second], first)
        const { categoryScale } = layout.vertical
        const width = categoryScale.step / 2
        const start = categoryScale.getSlotStart(0)

        expect(getColumns([first, second], first).rects[0].absolute)
            .toMatchObject({ x: start + width / 2, width })
        expect(getColumns([first, second], second).rects[0].absolute)
            .toMatchObject({ x: start + width * 1.5, width })
    })

    it('Should cap column by y max', () => {
        const series = createSeries(PlotType.Column, [10, 400])
        const { layout, rects } = getColumns([series], series, { yMax: 100 })

        expect(rects[1].absolute.height)
            .toBe(layout.vertical.baseline - layout.vertical.valueScale.getCoordinate(100))
    })

    it('Should skip columns with missing values', () => {
        const series = createSeries(PlotType.Column, [10, null, 40])
        const { layout, rects } = getColumns([series], series)
        const { categoryScale } = layout.vertical

        expect(rects.map(rect => rect.absolute.x))
            .toEqual([categoryScale.getSlotCenter(0), categoryScale.getSlotCenter(2)])
    })

    it('Should fade and mark column cut by y max', () => {
        const series = createSeries(PlotType.Column, [10, 400])
        const { layout, rects, marks } = getColumns([series], series, { yMax: 100 })
        const { x, width } = rects[1].absolute
        const fade = getRenderItemRectangle(marks[0].shape)

        expect(marks.map(mark => mark.key))
            .toEqual([
                `series-${ PlotType.Column }-cap-fade-C1-0`,
                `series-${ PlotType.Column }-cap-caret-C1-0`,
                `series-${ PlotType.Column }-cap-value-C1-0`,
            ])
        expect([fade.absolute.x, fade.absolute.y, fade.absolute.width])
            .toEqual([x - width / 2, layout.vertical.valueScale.getCoordinate(100), width])
    })

    it('Should not mark column equal to y max', () => {
        const series = createSeries(PlotType.Column, [10, 100])

        expect(getColumns([series], series, { yMax: 100 }).marks)
            .toEqual([])
    })

    it('Should not mark disabled column above y max', () => {
        const series = createSeries(PlotType.Column, [400], { disabled: true })

        expect(getColumns([series, createSeries(PlotType.Line, [5])], series, { yMax: 100 }).marks)
            .toEqual([])
    })

    it('Should collapse disabled column', () => {
        const series = createSeries(PlotType.Column, [10], { disabled: true })

        expect(getColumns([series, createSeries(PlotType.Line, [5])], series).rects[0].absolute)
            .toMatchObject({ width: 0, height: 0 })
    })

    it('Should skip columns that are not positive on log scale', () => {
        const series = createSeries(PlotType.Column, [10, -5, 0, 100])
        const { layout, rects } = getColumns([series], series, { yScale: PlotScaleType.Log })
        const { baseline, valueScale } = layout.vertical

        expect(rects.map(rect => rect.absolute.height))
            .toEqual([baseline - valueScale.getCoordinate(10), baseline - valueScale.getCoordinate(100)])
    })
})