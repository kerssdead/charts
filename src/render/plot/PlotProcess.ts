import type { QueueAction } from '@/builders/QueueItemsBuilder'
import type { ProcessContext } from '@/render/ChartProcess'
import ChartProcess from '@/render/ChartProcess'
import PlotAxes from '@/render/plot/PlotAxes'
import PlotLayout from '@/render/plot/PlotLayout'
import PlotSeriesGroups from '@/render/plot/PlotSeriesGroups'
import PlotSeriesItems from '@/render/plot/PlotSeriesItems'
import PlotTitles from '@/render/plot/PlotTitles'
import type PlotData from '@/types/data/PlotData'
import type PlotPoint from '@/types/PlotPoint'
import type PlotSeries from '@/types/PlotSeries'
import type Point from '@/types/Point'
import type ProcessSettings from '@/types/ProcessSettings'
import type ValueAxis from '@/types/ValueAxis'

export default class PlotProcess extends ChartProcess<PlotData> {
    private readonly seriesGroups: PlotSeriesGroups

    private readonly layout: PlotLayout

    private readonly titles: PlotTitles

    private readonly axes: PlotAxes

    private readonly seriesItems: PlotSeriesItems

    constructor(data: PlotData, pixel: Point, settings: ProcessSettings, context: ProcessContext) {
        super(data, pixel, settings, context)

        this.seriesGroups = new PlotSeriesGroups(data.values, this.state.isDisabled)
        this.layout = new PlotLayout(data, this.units, this.seriesGroups, settings.textContext)
        this.titles = new PlotTitles(data, this.units, this.layout)
        this.axes = new PlotAxes(data, this.units, this.layout, this.theme)
        this.seriesItems = new PlotSeriesItems(
            data.values,
            this.layout,
            settings.disableInteractions ? undefined : (series, value) => this.getValueTooltip(series, value),
            this.theme,
        )
    }

    get isHorizontal(): boolean {
        return this.seriesGroups.isHorizontal
    }

    getAxisY(value: number): number {
        return this.layout.vertical.valueScale.getCoordinate(value)
    }

    getAxisValue(y: number): number {
        return this.layout.vertical.valueScale.getValue(y)
    }

    getValueAxis(): ValueAxis {
        return this
    }

    isEmpty(): boolean {
        return !this.seriesGroups.enabledSeries.some(series => series.values.length)
    }

    getData(): QueueAction[] {
        return [this.titles.getItems(), this.axes.getItems(), ...this.seriesItems.getItems()]
    }

    private getValueTooltip(series: PlotSeries, value: PlotPoint) {
        return this.tooltip(
            series.label,
            value.label ?? this.layout.formatX(value.x),
            this.formatValue(value.y ?? ''),
        )
    }
}