import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { getRenderItemLine, getRenderItemRectangle, getRenderItemText } from '@/helpers/RenderItemShapes'
import PlotProcess from '@/render/plot/PlotProcess'
import { PlotAxisType, PlotType } from '@/static/Enums'
import { LIGHT_THEME } from '@/Theme'
import type PlotData from '@/types/data/PlotData'
import PlotSeries from '@/types/PlotSeries'
import type ProcessSettings from '@/types/ProcessSettings'
import RenderItemLine from '@/types/RenderItemLine'
import RenderItemRectangle from '@/types/RenderItemRectangle'
import RenderItemText from '@/types/RenderItemText'
import { resolveTooltip } from '@/types/Tooltip'

import { createState } from './ViewStateTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

const PIXEL = { x: 5000 / 800, y: 5000 / 500 }

const SETTINGS: ProcessSettings = { valuePostfix: undefined, theme: LIGHT_THEME }

function getTexts(data: Partial<PlotData>) {
    const plotData = { values: [], ...data } as PlotData
    const process = new PlotProcess(plotData, PIXEL, SETTINGS, { state: createState(plotData) })
    const items = QueueItemsBuilder.build(process.getData())

    return new Map(items
        .filter(item => item.key && item.shape instanceof RenderItemText)
        .map(item => [item.key ?? '', getRenderItemText(item.shape)]))
}

function leftEdge(text: RenderItemText) {
    return text.absolute.x - text.value.length * text.fontSize / 4 * PIXEL.x
}

describe('Getting plot data', () => {
    it('Should omit line tooltip closures when interactions are disabled', () => {
        const data = {
            xType: PlotAxisType.Text,
            values: [new PlotSeries({ type: PlotType.Line, label: 'Orders', values: [{ x: 'Day 1', y: 5 }] })],
        } as PlotData
        const settings = { ...SETTINGS, disableInteractions: true }
        const process = new PlotProcess(data, PIXEL, settings, { state: createState(data) })
        const item = QueueItemsBuilder.build(process.getData()).find(item => item.shape instanceof RenderItemLine)

        expect(item && getRenderItemLine(item.shape).tooltips)
            .toEqual([])
    })

    it('Should omit rectangle tooltip closures when interactions are disabled', () => {
        const data = {
            xType: PlotAxisType.Text,
            values: [new PlotSeries({
                type: PlotType.Column,
                label: 'Orders',
                values: [{ x: 'Day 1', y: 5 }],
            })],
        } as PlotData
        const settings = { ...SETTINGS, disableInteractions: true }
        const process = new PlotProcess(data, PIXEL, settings, { state: createState(data) })
        const item = QueueItemsBuilder.build(process.getData())
            .find(item => item.shape instanceof RenderItemRectangle)

        expect(item?.tooltipTemplate)
            .toBeUndefined()
    })

    it('Should keep first x-axis label right of y-axis labels', () => {
        const texts = getTexts({
            xType: PlotAxisType.Date,
            values: [new PlotSeries({
                type: PlotType.Line,
                label: 'Orders',
                values: Array.from({ length: 60 }, (_, i) => ({
                    x: new Date(Date.UTC(2025, 0, 1 + i)).toISOString(),
                    y: i * 10,
                })),
            })] as PlotData['values'],
        })

        const yLabel = texts.get('y-label-0')
        const xLabel = texts.get('x-category-0')

        expect(xLabel && yLabel && leftEdge(xLabel) > yLabel.absolute.x)
            .toBe(true)
    })

    it('Should scale stacking columns to y-axis when yMax is less than stack total', () => {
        const values = [300, 280, 50, 35, 20]
        const process = new PlotProcess({
            yMax: 250,
            xType: PlotAxisType.Text,
            values: [
                new PlotSeries({
                    type: PlotType.StackingColumn,
                    id: 'apples',
                    label: 'Apples',
                    values: values.map((y, i) => ({ x: `Day ${ String(i) }`, y: y.toString() })),
                }),
                new PlotSeries({
                    type: PlotType.StackingColumn,
                    id: 'pears',
                    label: 'Pears',
                    values: values.map((_, i) => ({ x: `Day ${ String(i) }`, y: i < 2 ? '15' : '0' })),
                }),
            ],
        } as PlotData, PIXEL, SETTINGS, { state: createState() })

        const rects = new Map(QueueItemsBuilder.build(process.getData())
            .filter(item => item.shape instanceof RenderItemRectangle)
            .map(item => [item.key ?? '', getRenderItemRectangle(item.shape)]))

        values.forEach((y, i) => {
            expect(rects.get(`apples-rect-Day ${ String(i) }-0`)?.absolute.height)
                .toBeCloseTo(process.getAxisY(0) - process.getAxisY(Math.min(y, 250)))
        })
    })

    it('Should use the point label in tooltip when it has one', () => {
        const data = {
            xType: PlotAxisType.Text,
            values: [{
                type: PlotType.Column,
                label: 'Orders',
                values: [{ x: 'Day 1', y: 5, label: 'Special day' }],
            }],
        } as unknown as PlotData
        const process = new PlotProcess(data, PIXEL, SETTINGS, { state: createState(data) })
        const tooltips = QueueItemsBuilder.build(process.getData())
            .map(item => resolveTooltip(item.tooltipTemplate ?? null))

        expect(tooltips.some(tooltip => tooltip?.includes('Special day')))
            .toBe(true)
    })

    it('Should use the formatted x in tooltip when the point has no label', () => {
        const data = {
            xType: PlotAxisType.Text,
            values: [{ type: PlotType.Column, label: 'Orders', values: [{ x: 'Day 1', y: 5 }] }],
        } as unknown as PlotData
        const process = new PlotProcess(data, PIXEL, SETTINGS, { state: createState(data) })
        const tooltips = QueueItemsBuilder.build(process.getData())
            .map(item => resolveTooltip(item.tooltipTemplate ?? null))

        expect(tooltips.some(tooltip => tooltip?.includes('Day 1')))
            .toBe(true)
    })
})