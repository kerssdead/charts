import { getRenderItemRectangle, getRenderItemText } from '@/helpers/RenderItemShapes'
import { getColumnGroups } from '@/render/plot/PlotColumnGroups'
import PlotStackedColumnItems from '@/render/plot/PlotStackedColumnItems'
import { PlotScaleType, PlotType } from '@/static/Enums'
import type PlotData from '@/types/data/PlotData'
import type PlotSeries from '@/types/PlotSeries'
import RenderItemRectangle from '@/types/RenderItemRectangle'

import { buildItems, createPlot, createSeries } from './PlotTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

const getStacks = (all: PlotSeries[], data: Partial<PlotData> = {}) => {
    const plot = createPlot(all, data)
    const stackedColumns = new PlotStackedColumnItems(
        plot.layout,
        plot.style,
        plot.seriesGroups,
        getColumnGroups(plot.seriesGroups.enabledSeries),
    )
    const stacks = new Map<string, number>()
    const items = all.filter(series => series.type === PlotType.StackingColumn)
        .map(series => buildItems(stackedColumns.getItems(series, stacks)))
    const rects = items.map(seriesItems => {
        return seriesItems.filter(item => item.shape instanceof RenderItemRectangle && !(item.key ?? '').includes('-cap-'))
            .map(item => getRenderItemRectangle(item.shape))
    })
    const marks = items.map(seriesItems => seriesItems.filter(item => (item.key ?? '').includes('-cap-')))

    return { ...plot, rects, marks }
}

describe('Getting plot stacked column items', () => {
    it('Should stack next series on top of previous ones', () => {
        const { layout, rects } = getStacks([
            createSeries(PlotType.StackingColumn, [10]),
            createSeries(PlotType.StackingColumn, [30]),
        ])
        const { baseline, valueScale } = layout.vertical
        const [bottom, top] = rects.map(series => series[0].absolute)

        expect(bottom.y)
            .toBe(baseline)
        expect(bottom.height)
            .toBe(baseline - valueScale.getCoordinate(10))
        expect(top.y)
            .toBe(baseline - bottom.height)
        expect(top.height)
            .toBeCloseTo(valueScale.getCoordinate(10) - valueScale.getCoordinate(40))
    })

    it('Should stack negative values down separately', () => {
        const { layout, rects } = getStacks([
            createSeries(PlotType.StackingColumn, [10]),
            createSeries(PlotType.StackingColumn, [-20]),
            createSeries(PlotType.StackingColumn, [-5]),
        ])
        const { baseline, valueScale } = layout.vertical

        expect(rects[1][0].absolute.y)
            .toBe(baseline)
        expect(rects[2][0].absolute.y)
            .toBe(valueScale.getCoordinate(-20))
    })

    it('Should round only top of stack', () => {
        const { rects } = getStacks([
            createSeries(PlotType.StackingColumn, [10]),
            createSeries(PlotType.StackingColumn, [30]),
        ])

        expect(rects[0][0].radii)
            .toEqual([0, 0, 0, 0])
        expect(rects[1][0].radii)
            .toEqual([80, 80, 0, 0])
    })

    it('Should limit stack height to y max', () => {
        const { layout, rects } = getStacks(
            [createSeries(PlotType.StackingColumn, [80]), createSeries(PlotType.StackingColumn, [80])],
            { yMax: 100 },
        )
        const { baseline, valueScale } = layout.vertical

        expect(rects[0][0].absolute.height)
            .toBe(baseline - valueScale.getCoordinate(80))
        expect(rects[1][0].absolute.height)
            .toBeCloseTo(valueScale.getCoordinate(80) - valueScale.getCoordinate(100))
    })

    it('Should round last visible part when stack top is clipped by y max', () => {
        const { rects } = getStacks(
            [createSeries(PlotType.StackingColumn, [100]), createSeries(PlotType.StackingColumn, [20])],
            { yMax: 100 },
        )

        expect(rects[0][0].radii)
            .toEqual([80, 80, 0, 0])
        expect(rects[1][0].absolute.height)
            .toBe(0)
    })

    it('Should skip stack parts with missing values', () => {
        const { layout, rects } = getStacks([
            createSeries(PlotType.StackingColumn, [10, null]),
            createSeries(PlotType.StackingColumn, [20, 30]),
        ])
        const { baseline, valueScale } = layout.vertical

        expect(rects[0].length)
            .toBe(1)
        expect(rects[1][1].absolute)
            .toMatchObject({ y: baseline, height: baseline - valueScale.getCoordinate(30) })
    })

    it('Should fade and mark only stack part cut by y max', () => {
        const { layout, rects, marks } = getStacks(
            [
                createSeries(PlotType.StackingColumn, [60], { id: 'a' }),
                createSeries(PlotType.StackingColumn, [60], { id: 'b' }),
                createSeries(PlotType.StackingColumn, [60], { id: 'c' }),
            ],
            { yMax: 100 },
        )
        const top = layout.vertical.valueScale.getCoordinate(100)
        const { x, width } = rects[1][0].absolute

        expect(marks.map(seriesMarks => seriesMarks.map(mark => mark.key)))
            .toEqual([[], ['b-cap-fade-C0-0', 'b-cap-caret-C0-0', 'b-cap-value-C0-0'], []])
        expect((getRenderItemRectangle(marks[1][0].shape)).absolute)
            .toMatchObject({ x, y: top, width })
    })

    it('Should label capped stack with its total', () => {
        const { marks } = getStacks(
            [createSeries(PlotType.StackingColumn, [60]), createSeries(PlotType.StackingColumn, [70])],
            { yMax: 100 },
        )

        expect((getRenderItemText(marks[1][2].shape)).value)
            .toBe('130')
    })

    it('Should not mark stack that fits y max', () => {
        const { marks } = getStacks(
            [createSeries(PlotType.StackingColumn, [40]), createSeries(PlotType.StackingColumn, [60])],
            { yMax: 100 },
        )

        expect(marks.flat())
            .toEqual([])
    })

    it('Should place stack after regular columns in slot', () => {
        const { layout, rects } = getStacks([
            createSeries(PlotType.Column, [10]),
            createSeries(PlotType.StackingColumn, [10]),
        ])
        const { categoryScale } = layout.vertical

        expect(rects[0][0].absolute)
            .toMatchObject({
                x: categoryScale.getSlotStart(0) + categoryScale.step / 2,
                width: categoryScale.step / 2,
            })
    })

    it('Should collapse disabled stack part', () => {
        const disabled = createSeries(PlotType.StackingColumn, [10], { disabled: true })
        const { rects } = getStacks([createSeries(PlotType.StackingColumn, [10]), disabled])

        expect(rects[1][0].absolute.height)
            .toBe(0)
    })

    it('Should stack from log baseline between stacked values on log scale', () => {
        const { layout, rects } = getStacks(
            [createSeries(PlotType.StackingColumn, [10]), createSeries(PlotType.StackingColumn, [30])],
            { yScale: PlotScaleType.Log },
        )
        const { baseline, valueScale } = layout.vertical
        const [bottom, top] = rects.map(series => series[0].absolute)

        expect([bottom.y, bottom.height])
            .toEqual([baseline, baseline - valueScale.getCoordinate(10)])
        expect(top.y)
            .toBe(valueScale.getCoordinate(10))
        expect(top.height)
            .toBeCloseTo(valueScale.getCoordinate(10) - valueScale.getCoordinate(40))
    })

    it('Should skip stack parts that are not positive on log scale', () => {
        const { rects } = getStacks(
            [createSeries(PlotType.StackingColumn, [10]), createSeries(PlotType.StackingColumn, [-5])],
            { yScale: PlotScaleType.Log },
        )

        expect(rects.map(series => series.length))
            .toEqual([1, 0])
    })

    it('Should collapse disabled stack part on log scale', () => {
        const disabled = createSeries(PlotType.StackingColumn, [10], { disabled: true })
        const { rects } = getStacks(
            [disabled, createSeries(PlotType.StackingColumn, [10])],
            { yScale: PlotScaleType.Log },
        )

        expect(rects[0][0].absolute.height)
            .toBe(0)
    })

    it('Should clip every segment of a stack with a thin top to one rounded outline', () => {
        const { layout, rects } = getStacks(
            [createSeries(PlotType.StackingColumn, [99], { id: 'a' }), createSeries(PlotType.StackingColumn, [10], { id: 'b' })],
            { yMax: 100 },
        )
        const { baseline, valueScale } = layout.vertical
        const { x, width } = rects[0][0].absolute
        const top = valueScale.getCoordinate(100)

        expect(rects.map(seriesRects => seriesRects[0].clip))
            .toEqual(Array(2).fill({ x, y: top, width, height: baseline - top + 80, radius: 80 }))
    })

    it('Should extend the clip below the baseline so the stack bottom stays square', () => {
        const { layout, rects } = getStacks(
            [createSeries(PlotType.StackingColumn, [99], { id: 'a' }), createSeries(PlotType.StackingColumn, [10], { id: 'b' })],
            { yMax: 100 },
        )
        const clip = rects[0][0].clip

        expect((clip?.y ?? 0) + (clip?.height ?? 0))
            .toBe(layout.vertical.baseline + 80)
    })

    it('Should extend the clip above the baseline for negative stacks', () => {
        const { layout, rects } = getStacks([
            createSeries(PlotType.StackingColumn, [-1000], { id: 'a' }),
            createSeries(PlotType.StackingColumn, [-1], { id: 'b' }),
        ])
        const clip = rects[0][0].clip

        expect(clip?.y)
            .toBe(layout.vertical.baseline - 80)
    })

    it('Should not clip stacks whose top segment shows its own rounded corners', () => {
        const { rects } = getStacks(
            [createSeries(PlotType.StackingColumn, [40], { id: 'a' }), createSeries(PlotType.StackingColumn, [60], { id: 'b' })],
            { yMax: 100 },
        )

        expect(rects.flat().map(rect => rect.clip))
            .toEqual([null, null])
    })
})