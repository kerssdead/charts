import { normalize } from '@/charts/Settings'
import noop from '@/helpers/Noop'
import { ChartType, LegendPlace, PlotAxisType } from '@/static/Enums'
import TextResources from '@/static/TextResources'
import type ChartOptions from '@/types/ChartOptions'
import type SegmentedBarData from '@/types/data/SegmentedBarData'
import type TreeBarData from '@/types/data/TreeBarData'
import PlotSeries from '@/types/PlotSeries'
import Sector from '@/types/Sector'
import TreeBarRow from '@/types/TreeBarRow'

import { getPlotSeries } from './ModelInstances'

describe('Normalizing settings', () => {
    beforeEach(() => {
        jest.spyOn(console, 'warn').mockImplementation(() => {
            noop()
        })
    })

    afterEach(() => {
        jest.restoreAllMocks()
    })

    it('Should convert legacy type and data to charts', () => {
        const settings = normalize({ type: ChartType.Pie, data: { values: [] } })

        expect(settings.charts.map(chart => chart.type))
            .toEqual([ChartType.Pie])
    })

    it('Should default chart type to plot', () => {
        const settings = normalize({ charts: [{ data: { values: [] } }] })

        expect(settings.charts[0].type)
            .toBe(ChartType.Plot)
    })

    it('Should not mutate source', () => {
        const source = { type: ChartType.Pie, data: { values: [{ value: '5' }] } } as unknown as ChartOptions

        normalize(source)

        expect(source.data?.values[0].value)
            .toBe('5')
    })

    it('Should normalize named colors through the settings canvas factory without replacing the shared factory', () => {
        const context = {
            fillStyle: '',
            clearRect: jest.fn(),
            fillRect: jest.fn(),
            getImageData: () => ({ data: [12, 34, 56, 255] }),
        }
        const chartFactory = jest.fn(() => ({ getContext: () => context } as unknown as HTMLCanvasElement))
        const settings = normalize({
            type: ChartType.Pie,
            data: { values: [{ value: 1, color: 'custom-color' }] },
            createCanvas: chartFactory,
        } as unknown as ChartOptions)

        expect(settings.charts[0].data.values[0].color)
            .toBe('#0c2238')
        expect(chartFactory)
            .toHaveBeenCalled()
        expect(settings.canvasFactory)
            .toBe(chartFactory)
    })

    it('Should wrap values and assign labels and ids', () => {
        const settings = normalize({
            charts: [
                { type: ChartType.Pie, data: { values: [{ value: 1 }, { value: 2 }], enableMerging: false } },
                { type: ChartType.Plot, data: { values: [{ values: [] }] } },
            ],
        } as unknown as ChartOptions)

        const [pie, plot] = settings.charts.map(chart => chart.data.values)

        expect(pie[0])
            .toBeInstanceOf(Sector)
        expect(plot[0])
            .toBeInstanceOf(PlotSeries)
        expect(pie.map(value => value.id))
            .toEqual([`${ TextResources.noLabel }-0`, `${ TextResources.noLabel }-1`])
    })

    it('Should merge same label sectors after parsing numbers', () => {
        const settings = normalize({
            type: ChartType.Pie,
            data: { values: [{ label: 'A', value: '1' }, { label: 'A', value: '2' }] },
        } as unknown as ChartOptions)

        expect(settings.charts[0].data.values.map(value => value.value))
            .toEqual([3])
    })

    it('Should parse numbers and replace invalid with null', () => {
        const settings = normalize({
            charts: [
                {
                    type: ChartType.Pie,
                    data: {
                        values: [
                            { label: 'A', value: '12' },
                            { label: 'B', value: 'abc' },
                            { label: 'C', value: '' },
                            { label: 'D', value: Number.NaN },
                        ],
                    },
                },
                { type: ChartType.Plot, data: { values: [{ label: 'E', values: [{ x: 1, y: '3.5' }] }] } },
            ],
        } as unknown as ChartOptions)

        const [pie, plot] = settings.charts.map(chart => chart.data.values)

        expect(pie.map(value => value.value))
            .toEqual([12, null, null, null])
        expect(getPlotSeries(plot[0]).values[0].y)
            .toBe(3.5)
    })

    it('Should parse values, points and stops with number locale', () => {
        const settings = normalize({
            numberLocale: 'de-DE',
            charts: [
                { type: ChartType.Pie, data: { values: [{ label: 'A', value: '1.234,5' }] } },
                { type: ChartType.Plot, data: { values: [{ label: 'B', values: [{ x: 1, y: '2.000' }] }] } },
                { type: ChartType.SegmentedBar, data: { values: [{ value: 1 }], stops: [{ value: '12,5%' }] } },
            ],
        } as unknown as ChartOptions)

        const [pie, plot, segmentedBar] = settings.charts.map(chart => chart.data)

        expect(pie.values[0].value)
            .toBe(1234.5)
        expect(getPlotSeries(plot.values[0]).values[0].y)
            .toBe(2000)
        expect((segmentedBar as SegmentedBarData).stops[0].value)
            .toBe(12.5)
    })

    it('Should replace missing and invalid y with null', () => {
        const ys = [undefined, null, '', 'N/A', Number.NaN, Infinity, -Infinity, '1 000', 0]
        const settings = normalize({
            type: ChartType.Plot,
            data: { values: [{ label: 'A', values: ys.map((y, x) => ({ x, y })) }] },
        } as unknown as ChartOptions)

        expect(getPlotSeries(settings.charts[0].data.values[0]).values.map(point => point.y))
            .toEqual([null, null, null, null, null, null, null, 1000, 0])
    })

    it('Should replace a point without y with null', () => {
        const settings = normalize({
            type: ChartType.Plot,
            data: { values: [{ label: 'A', values: [{ x: 1 }] }] },
        } as unknown as ChartOptions)

        expect(getPlotSeries(settings.charts[0].data.values[0]).values[0].y)
            .toBeNull()
    })

    it('Should disable tooltip and legend when not applicable', () => {
        const settings = normalize({
            type: ChartType.Gauge,
            data: { values: [{ value: 1 }] },
            enableTooltip: true,
            enableLegend: true,
            disableInteractions: true,
        } as unknown as ChartOptions)

        expect([settings.enableTooltip, settings.enableLegend])
            .toEqual([false, false])
    })

    it('Should convert dates to the same ISO string for the same moment and keep milliseconds', () => {
        const settings = normalize({
            type: ChartType.Plot,
            data: {
                xType: PlotAxisType.Date,
                values: [
                    {
                        label: 'A',
                        values: [
                            { x: new Date('2024-01-02T03:04:05.000Z'), y: 1 },
                            { x: '2024-01-02T03:04:05.000Z', y: 2 },
                            { x: '2024-01-02T03:04:05.001Z', y: 3 },
                        ],
                    },
                ],
            },
        } as unknown as ChartOptions)

        expect(getPlotSeries(settings.charts[0].data.values[0]).values.map(point => point.x))
            .toEqual(['2024-01-02T03:04:05.000Z', '2024-01-02T03:04:05.000Z', '2024-01-02T03:04:05.001Z'])
    })

    it('Should keep values of unknown chart type untouched', () => {
        const settings = normalize({
            charts: [{ type: -1, data: { values: [{ label: 'A', value: '5' }, { label: 'A', value: '1' }] } }],
        } as unknown as ChartOptions)

        expect(settings.charts[0].data.values)
            .toEqual([{ label: 'A', value: '5' }, { label: 'A', value: '1' }])
    })

    it('Should keep same label values of segmented bar', () => {
        const settings = normalize({
            type: ChartType.SegmentedBar,
            data: { values: [{ label: 'A', value: 1 }, { label: 'A', value: 3 }] },
        } as unknown as ChartOptions)

        expect(settings.charts[0].data.values.map(value => value.value))
            .toEqual([1, 3])
    })

    it('Should skip charts without data or values', () => {
        expect(() => normalize({
            charts: [{ type: ChartType.Pie }, { type: ChartType.SegmentedBar, data: { stops: [{ value: '1' }] } }],
        } as unknown as ChartOptions))
            .not
            .toThrow()
    })

    it('Should prepare nested tree bar rows and parts', () => {
        const settings = normalize({
            type: ChartType.TreeBar,
            data: {
                values: [{ label: 'Lorem', parts: [{ value: '5' }], children: [{ label: 'Ipsum', parts: [{ value: 2 }] }] }],
            },
        } as unknown as ChartOptions)

        const [root] = (settings.charts[0].data as TreeBarData).values
        const child = root.children?.[0]

        expect([root instanceof TreeBarRow, child instanceof TreeBarRow, root.parts[0] instanceof Sector])
            .toEqual([true, true, true])
        expect([root.parts[0].value, root.parts[0].label, child?.id])
            .toEqual([5, undefined, 'Ipsum-0'])
    })

    it('Should parse tree bar parts and keep number locale for cells', () => {
        const settings = normalize({
            type: ChartType.TreeBar,
            numberLocale: 'de-DE',
            data: { values: [{ label: 'Lorem', parts: [{ value: '1.500' }] }] },
        } as unknown as ChartOptions)

        const data = settings.charts[0].data as TreeBarData

        expect([data.values[0].parts[0].value, data.numberLocale])
            .toEqual([1500, 'de-DE'])
    })

    it('Should inherit tree bar colors from parent rows and base color', () => {
        const settings = normalize({
            type: ChartType.TreeBar,
            baseColor: '#336699',
            data: {
                values: [{
                    label: 'Lorem',
                    parts: [{ value: 1 }],
                    children: [{ label: 'Ipsum', color: '#ff0000', parts: [{ value: 1 }, { value: 1, color: '#00ff00' }] }],
                }],
            },
        } as unknown as ChartOptions)

        const [root] = (settings.charts[0].data as TreeBarData).values
        const child = root.children?.[0]

        expect([root.parts[0].color, child?.parts[0].color, child?.parts[1].color])
            .toEqual(['#336699', '#ff0000', '#00ff00'])
    })

    it('Should parse numbers with locale when number locale is not set', () => {
        const settings = normalize({
            locale: 'de-DE',
            charts: [{ type: ChartType.Pie, data: { values: [{ label: 'A', value: '1.234,5' }] } }],
        } as unknown as ChartOptions)

        expect((settings.charts[0].data as { values: { value: number }[] }).values[0].value)
            .toBe(1234.5)
    })

    it('Should prefer number locale over locale for parsing', () => {
        const settings = normalize({
            locale: 'en-US',
            numberLocale: 'de-DE',
            charts: [{ type: ChartType.Pie, data: { values: [{ label: 'A', value: '1.234,5' }] } }],
        } as unknown as ChartOptions)

        expect((settings.charts[0].data as { values: { value: number }[] }).values[0].value)
            .toBe(1234.5)
    })

    it('Should convert legacy numeric chart type and legend place', () => {
        const settings = normalize({
            legendPlace: 2,
            charts: [{ type: 1, data: { values: [] } }],
        })

        expect([settings.charts[0].type, settings.legendPlace])
            .toEqual([ChartType.Pie, LegendPlace.Top])
    })

    it('Should accept string chart type and legend place', () => {
        const settings = normalize({
            legendPlace: 'right',
            type: 'tree-bar',
            data: { values: [] },
        } as unknown as ChartOptions)

        expect([settings.charts[0].type, settings.legendPlace])
            .toEqual([ChartType.TreeBar, LegendPlace.Right])
    })

    it.each([
        [false, false, false],
        [true, false, true],
        [false, true, true],
    ])('Should resolve static mode %s with reduced motion %s to %s', (staticMode, reducedMotion, expected) => {
        Object.assign(globalThis, { matchMedia: () => ({ matches: reducedMotion }) })

        try {
            const settings = normalize({ staticMode, charts: [] })

            expect(settings.staticMode)
                .toBe(expected)
        } finally {
            delete (globalThis as Record<string, unknown>).matchMedia
        }
    })
})