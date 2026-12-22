import type { ChartOptions, ChartOptionsFor, PlotSeriesOptions } from '@/OCharts'
import { ChartType, PlotType } from '@/OCharts'

describe('public chart configuration types', () => {
    it('accepts chart-specific data, mixed Plot series and literal string types', () => {
        const plotSeries: PlotSeriesOptions[] = [
            { type: 'line', label: 'Line', values: [{ x: 1, y: 2 }] },
            { type: PlotType.Area, label: 'Area', values: [{ x: 2, y: 3 }] },
        ]
        const options = {
            type: 'plot',
            data: { xType: 'number', values: plotSeries },
        } satisfies ChartOptions
        const pieOptions: ChartOptionsFor<'pie'> = {
            type: 'pie',
            data: { values: [{ label: 'Share', value: 42 }] },
        }
        const multiple = {
            charts: [
                { type: ChartType.Pie, data: pieOptions.data },
                { type: 'heat-map', data: { xLabels: [], yLabels: [], color: '#000' } },
            ],
        } satisfies ChartOptions

        expect(options.data.values).toHaveLength(2)
        expect(multiple.charts).toHaveLength(2)
    })

    it('rejects chart data that belongs to a different chart type', () => {
        // @ts-expect-error Pie input does not accept HeatMap-only configuration.
        const invalidPie: ChartOptions = { type: 'pie', data: { values: [], xLabels: [], yLabels: [], color: 'red' } }

        expect(invalidPie.type).toBe('pie')
    })
})