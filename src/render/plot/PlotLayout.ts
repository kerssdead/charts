import Formatter from '@/helpers/Formatter'
import { short } from '@/helpers/Text'
import type TextContext from '@/helpers/TextContext'
import type Units from '@/helpers/Units'
import { getAxisValues } from '@/render/plot/PlotAxisValues'
import { getCapRoom } from '@/render/plot/PlotCapMarks'
import { BAND_SPACING, BAR_BAND_RATIO, X_LABEL_HEIGHT } from '@/render/plot/PlotConstants'
import PlotContinuousAxis from '@/render/plot/PlotContinuousAxis'
import { getMargin } from '@/render/plot/PlotMargins'
import PlotSection from '@/render/plot/PlotSection'
import type PlotSeriesGroups from '@/render/plot/PlotSeriesGroups'
import type { Slots } from '@/render/plot/PlotSlots'
import { getSlots } from '@/render/plot/PlotSlots'
import { COORDS_MAX_X, COORDS_MAX_Y } from '@/static/constants/Index'
import { PlotOrientation, PlotScaleType } from '@/static/Enums'
import TextResources from '@/static/TextResources'
import type PlotData from '@/types/data/PlotData'
import type Paddings from '@/types/Paddings'
import type PlotPoint from '@/types/PlotPoint'

export default class PlotLayout {
    readonly yMax?: number

    readonly margin: Paddings

    readonly vertical: PlotSection

    readonly horizontal: PlotSection

    constructor(
        private readonly data: PlotData,
        readonly units: Units,
        readonly seriesGroups: PlotSeriesGroups,
        readonly textContext?: TextContext,
    ) {
        const yMax = Number(data.yMax)

        this.yMax = yMax > 0 && Number.isFinite(yMax) ? yMax : undefined

        const verticalSlots = getSlots(seriesGroups.verticalSeries, data.xType)
        const horizontalSlots = getSlots(seriesGroups.barSeries, data.xType)

        const xScale = data.xScale ?? PlotScaleType.Category
        const yScale = data.yScale ?? PlotScaleType.Linear
        const verticalAxis = PlotContinuousAxis.create(verticalSlots, data.xType, xScale)
        const horizontalAxis = PlotContinuousAxis.create(horizontalSlots, data.xType, xScale)

        const { yAxisValues, xAxisValues } = getAxisValues(
            seriesGroups.enabledSeries,
            this.yMax,
            seriesGroups.hasOnlyBarSeries,
            yScale,
        )

        const margin = getMargin(
            units,
            data.simple,
            { left: this.leftTitle, bottom: this.bottomTitle },
            {
                leftLabels: this.getLeftLabels(horizontalAxis, horizontalSlots, yAxisValues),
                textContext,
            },
        )
        const capRoom = getCapRoom(units, seriesGroups.enabledSeries, this.yMax, {
            isBarOnly: seriesGroups.hasOnlyBarSeries,
            textContext,
        })

        this.margin = { ...margin, top: margin.top + capRoom.top, right: margin.right + capRoom.right }

        const { left, width, horizontalBand, verticalBand } = this.getArea()

        this.horizontal = new PlotSection({
            orientation: PlotOrientation.Horizontal,
            slots: horizontalSlots,
            axisValues: xAxisValues,
            band: horizontalBand,
            left,
            width,
            continuousAxis: horizontalAxis,
            valueScaleType: yScale,
        })

        this.vertical = new PlotSection({
            orientation: PlotOrientation.Vertical,
            slots: verticalSlots,
            axisValues: yAxisValues,
            band: verticalBand,
            left,
            width,
            continuousAxis: verticalAxis,
            valueScaleType: yScale,
        })
    }

    private getArea() {
        const left = this.margin.left
        const width = COORDS_MAX_X - this.margin.left - this.margin.right
        const top = this.margin.top
        const bottom = COORDS_MAX_Y - this.margin.bottom
        const barBottom = this.isMixed ? top + (bottom - top - this.bandGap) * BAR_BAND_RATIO : bottom

        return {
            left,
            width,
            horizontalBand: { top, bottom: barBottom },
            verticalBand: { top: this.isMixed ? barBottom + this.bandGap : top, bottom },
        }
    }

    get leftTitle(): string {
        return this.seriesGroups.isHorizontal ? this.data.xTitle : this.data.yTitle
    }

    get bottomTitle(): string {
        return this.seriesGroups.isHorizontal ? this.data.yTitle : this.data.xTitle
    }

    getCategoryLabels(section: PlotSection): string[] {
        const { isContinuous, labelValues } = section.categoryScale

        return isContinuous ? this.formatTicks(labelValues) : this.formatCategories(labelValues)
    }

    formatX(x: PlotPoint['x']): string {
        return Formatter.axis(x, this.data.xType, this.textContext?.locale)
    }

    formatValueLabel(value: number): string {
        const label = short(value, this.data.shortLabels, this.textContext?.locale)

        return value === this.yMax ? `${ this.textContext?.resources.max ?? TextResources.max } ${ label }` : label
    }

    capToYMax(y: number): number {
        return this.yMax === undefined ? y : Math.min(y, this.yMax)
    }

    isAboveYMax(y: number): boolean {
        return this.yMax !== undefined && y > this.yMax
    }

    private get isMixed() {
        return this.seriesGroups.rendersBars && !this.seriesGroups.isHorizontal
    }

    private get bandGap() {
        return this.units.y(X_LABEL_HEIGHT + BAND_SPACING)
    }

    private formatCategories(values: PlotPoint['x'][]) {
        return values.map(x => this.formatX(x))
    }

    private formatTicks(ticks: PlotPoint['x'][]) {
        return Formatter.axisTicks(ticks, this.data.xType, this.textContext?.locale)
    }

    private getHorizontalCategoryLabels(horizontalAxis: PlotContinuousAxis | null, horizontalSlots: Slots) {
        return horizontalAxis
            ? this.formatTicks(horizontalAxis.ticks)
            : this.formatCategories(horizontalSlots.values)
    }

    private getLeftLabels(
        horizontalAxis: PlotContinuousAxis | null,
        horizontalSlots: Slots,
        yAxisValues: number[],
    ) {
        const categoryLabels = this.seriesGroups.rendersBars
            ? this.getHorizontalCategoryLabels(horizontalAxis, horizontalSlots)
            : []
        const valueLabels = this.seriesGroups.isHorizontal
            ? []
            : yAxisValues.map(value => this.formatValueLabel(value))

        return [...categoryLabels, ...valueLabels]
    }
}