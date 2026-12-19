import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { withAlpha } from '@/helpers/Color'
import fail from '@/helpers/Errors'
import { clamp } from '@/helpers/Geometry'
import { stringWidth } from '@/helpers/Text'
import { getFittingFontSizeInRing } from '@/helpers/TextFit'
import type { ProcessContext } from '@/render/ChartProcess'
import ChartProcess from '@/render/ChartProcess'
import {
    ABOVE_MAX_MARK,
    BELOW_MIN_MARK,
    CANVAS_PADDING,
    LABEL_FONT_SIZE,
    LABEL_GAP,
    LEGEND_ITEM_SPACING,
    MARKER_RADIUS,
    MARKER_TEXT_GAP,
    RANGE_FONT_SIZE,
    RING_CORNER_RADIUS,
    RING_GAP,
    START_ANGLE,
    SWEEP_ANGLE,
    TRACK_ALPHA,
    VALUE_FONT_SIZE,
    VALUE_MIN_FONT_SIZE,
    VALUE_WIDTH_RATIO,
} from '@/render/gauge/GaugeConstants'
import type { LegendItem } from '@/render/gauge/GaugeLegend'
import * as GaugeLegend from '@/render/gauge/GaugeLegend'
import GaugeSizing from '@/render/gauge/GaugeSizing'
import type { GaugeStep } from '@/render/gauge/GaugeSteps'
import * as GaugeSteps from '@/render/gauge/GaugeSteps'
import * as GaugeValueLabels from '@/render/gauge/GaugeValueLabels'
import { AnimationTiming, COORDS_MAX_X, Layer } from '@/static/constants/Index'
import { ErrorType } from '@/static/Enums'
import type GaugeData from '@/types/data/GaugeData'
import type Point from '@/types/Point'
import type ProcessSettings from '@/types/ProcessSettings'
import type Sector from '@/types/Sector'

export default class GaugeProcess extends ChartProcess<GaugeData> {
    private readonly enabledSectors: Sector[]

    private readonly legendLines: LegendItem[][]

    private readonly steps: GaugeStep[]

    private readonly sizing: GaugeSizing

    constructor(data: GaugeData, pixel: Point, settings: ProcessSettings, context: ProcessContext) {
        super(data, pixel, settings, context)

        if (this.min > this.max) {
            fail(ErrorType.InvalidGaugeRange)
        }

        const formatValue = (value: number) => this.formatValue(value)
        const legendAvailableWidth = this.units.toPxX(COORDS_MAX_X) - this.units.toPxX(CANVAS_PADDING) * 2

        this.enabledSectors = data.values.filter(sector => !this.state.isDisabled(sector))
        this.legendLines = GaugeLegend.getLegendLines(
            GaugeLegend.getLegendItems(
                this.enabledSectors,
                value => this.formatValueWithRangeMark(value),
                this.settings.textContext,
            ),
            legendAvailableWidth,
        )
        this.steps = this.data.disableStepLabels
            ? []
            : GaugeSteps.getSteps(this.min, this.max, formatValue, this.settings.textContext)
        this.sizing = new GaugeSizing(this.units, {
            innerRadiusPercent: this.data.innerRadius,
            steps: this.steps,
            labelRowCount: this.labelRowCount,
            ringCount: this.enabledSectors.length,
        })
    }

    private get min() {
        return (this.data as Partial<GaugeData>).min ?? 0
    }

    private get max() {
        return (this.data as Partial<GaugeData>).max ?? 100
    }

    private get hasSingleValue() {
        return this.enabledSectors.length === 1
    }

    private get labelRowCount() {
        return this.hasSingleValue ? 2 : this.legendLines.length + 1
    }

    isEmpty(): boolean {
        return !this.enabledSectors.length
    }

    getData(): ((items: QueueItemsBuilder) => void)[] {
        if (this.isEmpty() || this.sizing.radius <= 0) {
            return []
        }

        return [
            (items: QueueItemsBuilder) => {
                for (const [ringIndex, sector] of this.enabledSectors.entries()) {
                    this.addTrack(items, ringIndex)
                    this.addRing(items, sector, ringIndex)
                }

                this.addLabels(items)
            },
        ]
    }

    private getUnclampedRatio(value: number) {
        const range = this.max - this.min

        return range === 0 || !Number.isFinite(value) ? 0 : (value - this.min) / range
    }

    private getValueRatio(value: number) {
        return clamp(this.getUnclampedRatio(value), 0, 1)
    }

    private formatValueWithRangeMark(value: number) {
        const text = this.formatValue(value)

        if (!Number.isFinite(value)) {
            return text
        }

        if (value > this.max) {
            return `${ text } ${ ABOVE_MAX_MARK }`
        }

        return value < this.min ? `${ text } ${ BELOW_MIN_MARK }` : text
    }

    private addRingShape(items: QueueItemsBuilder, ringIndex: number, endAngle: number) {
        const radius = this.sizing.radius - this.sizing.ringThickness * ringIndex

        return items.arc()
            .position(this.sizing.centerInCoords.x, this.sizing.centerInCoords.y)
            .startAngle(START_ANGLE)
            .endAngle(endAngle)
            .radius(this.units.x(radius))
            .innerRadius(this.units.x(radius - this.sizing.ringThickness))
            .gap(RING_GAP)
            .cornerRadius(RING_CORNER_RADIUS)
            .fill()
            .gradient()
    }

    private addTrack(items: QueueItemsBuilder, ringIndex: number) {
        if (!this.data.enableTrack) {
            return
        }

        this.addRingShape(items, ringIndex, START_ANGLE + SWEEP_ANGLE)
            .color(withAlpha(this.theme.text, TRACK_ALPHA))
            .layer(Layer.Base)
            .key(`gauge-track-${ String(ringIndex) }`)
            .init(AnimationTiming.gaugeInit, 0, true)
    }

    private addRing(items: QueueItemsBuilder, sector: Sector, ringIndex: number) {
        this.addRingShape(items, ringIndex, START_ANGLE + SWEEP_ANGLE * this.getValueRatio(sector.value ?? 0))
            .grow(START_ANGLE)
            .color(sector.color)
            .layer(Layer.Data)
            .key(`gauge-value-${ sector.id }`)
            .hoverGroup(`gauge-value-${ sector.id }`)
            .interact()
            .init(AnimationTiming.gaugeInit)
            .tooltip(this.getTooltipText(sector))
            .data(sector.data)
            .contextMenu()
    }

    private addLabels(items: QueueItemsBuilder) {
        const centerY = this.sizing.centerInCoords.y
        const labelRowYs = Array.from(
            { length: this.labelRowCount },
            (_, rowIndex) => centerY + this.units.y(LABEL_GAP + LABEL_FONT_SIZE * (rowIndex + .5)),
        )

        this.addRangeLabels(items, labelRowYs[0])
        this.addStepLabels(items)

        if (this.hasSingleValue) {
            this.addValueLabels(items, labelRowYs)
        } else {
            this.addLegend(items, labelRowYs.slice(1))
        }
    }

    private addRangeLabels(items: QueueItemsBuilder, y: number) {
        const { x } = this.sizing.centerInCoords
        const ringMiddleRadius = this.units.x(this.sizing.ringMiddleRadius)

        const minLabel = { key: 'gauge-min', text: this.formatValue(this.min) }
        const maxLabel = { key: 'gauge-max', text: this.formatValue(this.max) }
        const width = this.units.toPxX(COORDS_MAX_X)
        const padding = this.units.toPxX(CANVAS_PADDING)
        const minWidth = stringWidth(minLabel.text, RANGE_FONT_SIZE, this.settings.textContext)
        const maxWidth = stringWidth(maxLabel.text, RANGE_FONT_SIZE, this.settings.textContext)
        const rangeLabelOffset = Math.max(ringMiddleRadius, (minWidth + maxWidth) / 4 + 2)
        const minX = Math.max(this.units.toPxX(x) - rangeLabelOffset, minWidth / 2 + padding)
        const maxX = Math.min(this.units.toPxX(x) + rangeLabelOffset, width - maxWidth / 2 - padding)

        GaugeValueLabels.addText(items, minLabel, { x: this.units.x(minX), y }, RANGE_FONT_SIZE)
        GaugeValueLabels.addText(items, maxLabel, { x: this.units.x(maxX), y }, RANGE_FONT_SIZE)
    }

    private addStepLabels(items: QueueItemsBuilder) {
        const stepOrbit = {
            ...this.sizing.centerInCoords,
            radiusX: this.units.x(this.sizing.radius + LABEL_GAP),
            radiusY: this.units.y(this.sizing.radius + LABEL_GAP),
        }

        for (const [stepIndex, step] of this.steps.entries()) {
            items.text(step.text)
                .orbit(step.angle, stepOrbit)
                .size(RANGE_FONT_SIZE)
                .key(`gauge-step-${ String(stepIndex) }`)
                .init(AnimationTiming.gaugeLabelInit, AnimationTiming.gaugeInit, true)
        }
    }

    private addLegend(items: QueueItemsBuilder, lineYs: number[]) {
        for (const [lineIndex, legendLine] of this.legendLines.entries()) {
            let itemLeft = GaugeLegend.getLineLeft(legendLine, this.units.toPxX(COORDS_MAX_X))

            for (const legendItem of legendLine) {
                const textCenterX = itemLeft + MARKER_RADIUS + MARKER_TEXT_GAP
                                    + (legendItem.width - MARKER_RADIUS - MARKER_TEXT_GAP) / 2
                const textCenter = { x: this.units.x(textCenterX), y: lineYs[lineIndex] }

                this.addMarker(items, legendItem, this.units.x(itemLeft + MARKER_RADIUS), lineYs[lineIndex])
                GaugeValueLabels.addText(items, legendItem, textCenter, LABEL_FONT_SIZE)

                itemLeft += legendItem.width + LEGEND_ITEM_SPACING
            }
        }
    }

    private addValueLabels(items: QueueItemsBuilder, labelRowYs: number[]) {
        const { x, y } = this.sizing.centerInCoords

        const singleSector = this.enabledSectors[0]
        const value: unknown = Reflect.get(singleSector, 'value')
        const valueText = typeof value === 'number'
            ? this.formatValueWithRangeMark(value)
            : this.formatValue(0)

        const rangeLabelWidth = Math.max(
            stringWidth(this.formatValue(this.min), RANGE_FONT_SIZE, this.settings.textContext),
            stringWidth(this.formatValue(this.max), RANGE_FONT_SIZE, this.settings.textContext),
        )
        const widthBetweenRangeLabels = (this.sizing.ringMiddleRadius - rangeLabelWidth / 2 - LABEL_GAP * 2) * 2

        const valueFontSize = getFittingFontSizeInRing(
            valueText,
            this.sizing,
            {
                widthRatio: VALUE_WIDTH_RATIO,
                maxFontSize: VALUE_FONT_SIZE,
                context: this.settings.textContext,
            },
        )
        const isValueInside = valueFontSize >= VALUE_MIN_FONT_SIZE

        if (isValueInside) {
            GaugeValueLabels.addText(
                items,
                { key: 'gauge-value-label', text: valueText },
                { x, y: y - this.units.y(valueFontSize / 2) },
                valueFontSize,
            )
        }

        const labelsBelow = [
            ...(isValueInside ? [] : [{ key: 'gauge-value-label', text: valueText }]),
            { key: 'gauge-label', text: singleSector.label ?? '' },
        ].filter(label => label.text)

        const labelsInRows = GaugeValueLabels.getLabelsInRows(
            labelsBelow,
            widthBetweenRangeLabels,
            labelRowYs.length,
            this.settings.textContext,
        )

        for (const label of labelsInRows) {
            GaugeValueLabels.addText(items, label, { x, y: labelRowYs[label.rowIndex] }, LABEL_FONT_SIZE)
        }
    }

    private addMarker(items: QueueItemsBuilder, legendItem: LegendItem, x: number, y: number) {
        items.arc()
            .position(x, y)
            .radius(this.units.x(MARKER_RADIUS))
            .fill()
            .color(legendItem.color)
            .key(`${ legendItem.key }-marker`)
            .init(AnimationTiming.gaugeLabelInit, AnimationTiming.gaugeInit, true)
    }

    private getTooltipText(sector: Sector) {
        const value = sector.value ?? 0

        return this.tooltip(sector.label, this.share(value, this.getUnclampedRatio(value)))
    }
}