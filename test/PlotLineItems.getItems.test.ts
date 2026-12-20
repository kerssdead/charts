import { getRenderItemLine } from '@/helpers/RenderItemShapes'
import { traceLinePath } from '@/render/canvas/CanvasLinePath'
import PlotItemStyle from '@/render/plot/PlotItemStyle'
import PlotLineItems from '@/render/plot/PlotLineItems'
import { LineDrawMode, PlotAxisType, PlotScaleType, PlotType } from '@/static/Enums'
import { LIGHT_THEME } from '@/Theme'
import type PlotData from '@/types/data/PlotData'
import type PlotSeries from '@/types/PlotSeries'
import type RenderItemLine from '@/types/RenderItemLine'
import { resolveTooltip } from '@/types/Tooltip'

import { buildItems, createPlot, createSeries } from './PlotTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

const getLine = (all: PlotSeries[], series: PlotSeries, data: Partial<PlotData> = {}) => {
    const plot = createPlot(all, data)
    const lines = new PlotLineItems(plot.layout, plot.style)

    return { ...plot, line: getRenderItemLine(buildItems(lines.getItems(series))[0].shape) }
}

const getLines = (all: PlotSeries[], series: PlotSeries, data: Partial<PlotData> = {}) => {
    const plot = createPlot(all, data)
    const lines = new PlotLineItems(plot.layout, plot.style)

    return { ...plot, items: buildItems(lines.getItems(series)) }
}

const curveCount = (line: RenderItemLine) => {
    const ctx = { moveTo: jest.fn(), lineTo: jest.fn(), bezierCurveTo: jest.fn() }

    line.pathTracer.updateCurve(line.absolute)
    traceLinePath(
        ctx as unknown as CanvasRenderingContext2D,
        line.pathTracer,
        line.absolute,
        line.absolute.length,
        0,
        line.absolute.length - 1,
    )

    return ctx.bezierCurveTo.mock.calls.length
}

describe('Getting plot line items', () => {
    it('Should put line stops at slot centers and values', () => {
        const series = createSeries(PlotType.Line, [10, 40])
        const { layout, line } = getLine([series], series)
        const { categoryScale, valueScale } = layout.vertical

        expect(line.absolute)
            .toEqual([
                { x: categoryScale.getSlotCenter(0), y: valueScale.getCoordinate(10) },
                { x: categoryScale.getSlotCenter(1), y: valueScale.getCoordinate(40) },
            ])
    })

    it('Should omit tooltip closures when line tooltips are disabled', () => {
        const series = createSeries(PlotType.Line, [10, 40])
        const plot = createPlot([series])
        const style = new PlotItemStyle(plot.layout, plot.seriesGroups, undefined, LIGHT_THEME)
        const lines = new PlotLineItems(plot.layout, style)
        const [item] = buildItems(lines.getItems(series))

        expect(getRenderItemLine(item.shape).tooltips)
            .toEqual([])
    })

    it('Should order stops by slot', () => {
        const series = createSeries(PlotType.Line, [], { values: [{ x: 3, y: 30 }, { x: 1, y: 10 }] })
        const { line } = getLine([series], series, { xType: PlotAxisType.Number })

        expect(line.tooltips.map(resolveTooltip))
            .toEqual([`${ series.label }: 10`, `${ series.label }: 30`])
    })

    it('Should not cap stops by y max', () => {
        const series = createSeries(PlotType.Line, [10, 400])
        const { layout, line } = getLine([series], series, { yMax: 100 })
        const { valueScale } = layout.vertical

        expect(line.absolute[1].y)
            .toBe(valueScale.getCoordinate(400))
    })

    it('Should use series dash', () => {
        const series = createSeries(PlotType.Line, [1], { dash: [4, 2] })

        expect(getLine([series], series).line.dash)
            .toEqual([4, 2])
    })

    it('Should use solid line without dash', () => {
        const series = createSeries(PlotType.Line, [1], { dash: undefined as unknown as number[] })

        expect(getLine([series], series).line.dash)
            .toEqual([])
    })

    it('Should use series draw mode for line', () => {
        const series = createSeries(PlotType.Line, [1, 2, 3], { drawMode: LineDrawMode.Smooth })

        expect(curveCount(getLine([series], series).line))
            .toBe(2)
    })

    it('Should use series draw mode for area', () => {
        const series = createSeries(PlotType.Area, [1, 2, 3], { drawMode: LineDrawMode.Smooth })

        expect(curveCount(getLine([series], series).line))
            .toBe(2)
    })

    it('Should draw straight without series draw mode', () => {
        const series = createSeries(PlotType.Line, [1, 2, 3])

        expect(curveCount(getLine([series], series).line))
            .toBe(0)
    })

    it('Should give area series a baseline at zero', () => {
        const series = createSeries(PlotType.Area, [10, 40])
        const { layout, line } = getLine([series], series)

        expect(line.area.baseline)
            .toBe(layout.vertical.baseline)
    })

    it('Should not give line series an area', () => {
        const series = createSeries(PlotType.Line, [10, 40])

        expect(getLine([series], series).line.area.baseline)
            .toBeNull()
    })

    it('Should clip line to plot', () => {
        const series = createSeries(PlotType.Line, [10, 40])
        const { layout, line } = getLine([series], series)
        const { top, bottom } = layout.vertical.band

        expect(line.clip)
            .toEqual({
                x: layout.margin.left,
                y: top,
                width: 5000 - layout.margin.left - layout.margin.right,
                height: bottom - top,
            })
    })

    it('Should clip line to its own band when mixed with bars', () => {
        const series = createSeries(PlotType.Line, [10, 40])
        const { layout, line } = getLine([createSeries(PlotType.Bar, [5, 20]), series], series)
        const { top, bottom } = layout.vertical.band

        expect([line.clip?.y, line.clip?.height, top > layout.margin.top])
            .toEqual([top, bottom - top, true])
    })

    it('Should break line at stops that are not positive on log scale', () => {
        const series = createSeries(PlotType.Line, [10, 0, 100])
        const { layout, items } = getLines([series], series, { yScale: PlotScaleType.Log })
        const { categoryScale, valueScale } = layout.vertical

        expect(items.map(item => (getRenderItemLine(item.shape)).absolute))
            .toEqual([
                [{ x: categoryScale.getSlotCenter(0), y: valueScale.getCoordinate(10) }],
                [{ x: categoryScale.getSlotCenter(2), y: valueScale.getCoordinate(100) }],
            ])
    })

    it('Should break line at missing values', () => {
        const series = createSeries(PlotType.Line, [10, 20, null, 30, 40])
        const { layout, items } = getLines([series], series)
        const { categoryScale } = layout.vertical

        expect(items.map(item => (getRenderItemLine(item.shape)).absolute.map(stop => stop.x)))
            .toEqual([
                [categoryScale.getSlotCenter(0), categoryScale.getSlotCenter(1)],
                [categoryScale.getSlotCenter(3), categoryScale.getSlotCenter(4)],
            ])
    })

    it('Should break line at missing values after ordering by slot', () => {
        const series = createSeries(PlotType.Line, [], {
            values: [{ x: 3, y: 30 }, { x: 2, y: null }, { x: 1, y: 10 }],
        })
        const { items } = getLines([series], series, { xType: PlotAxisType.Number })

        expect(items.map(item => (getRenderItemLine(item.shape)).tooltips.map(resolveTooltip)))
            .toEqual([[`${ series.label }: 10`], [`${ series.label }: 30`]])
    })

    it('Should treat a run of missing values as one gap', () => {
        const series = createSeries(PlotType.Line, [10, null, null, null, 40])

        expect(getLines([series], series).items.length)
            .toBe(2)
    })

    it('Should not start or end line with missing values', () => {
        const series = createSeries(PlotType.Line, [null, 20, 30, null])
        const { items } = getLines([series], series)

        expect(items.map(item => (getRenderItemLine(item.shape)).absolute.length))
            .toEqual([2])
    })

    it('Should keep a single stop between missing values', () => {
        const series = createSeries(PlotType.Line, [10, null, 20, null, 30])

        expect(getLines([series], series).items.map(item => (getRenderItemLine(item.shape)).absolute.length))
            .toEqual([1, 1, 1])
    })

    it('Should draw nothing when every value is missing', () => {
        const series = createSeries(PlotType.Line, [null, null])

        expect(getLines([series], series).items)
            .toEqual([])
    })

    it('Should key every run of the line', () => {
        const series = createSeries(PlotType.Line, [10, null, 20])

        expect(getLines([series], series).items.map(item => item.key))
            .toEqual([`series-${ PlotType.Line }-line-0`, `series-${ PlotType.Line }-line-1`])
    })

    it('Should break area at missing values', () => {
        const series = createSeries(PlotType.Area, [10, null, 20])
        const { layout, items } = getLines([series], series)

        expect(items.map(item => (getRenderItemLine(item.shape)).area.baseline))
            .toEqual([layout.vertical.baseline, layout.vertical.baseline])
    })
})