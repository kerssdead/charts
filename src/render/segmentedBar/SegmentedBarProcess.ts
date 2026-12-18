import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { sum } from '@/helpers/Collections'
import { contrastTextColor, withAlpha } from '@/helpers/Color'
import { clamp } from '@/helpers/Geometry'
import { formatPercent } from '@/helpers/Percent'
import { truncate } from '@/helpers/TextFit'
import type { ProcessContext } from '@/render/ChartProcess'
import ChartProcess from '@/render/ChartProcess'
import {
    LABEL_FONT_SIZE,
    LABEL_MAX_SHARE,
    MIN_PART_WIDTH,
    PADDING_X,
    PART_FONT_SIZE,
    PART_PADDING,
    PERCENT_SCALE,
    STOP_LAYER,
    STOP_OUTLINE,
    STOP_OVERFLOW,
    STOP_RADIUS,
    STOP_WIDTH,
    TRACK_ALPHA,
} from '@/render/segmentedBar/SegmentedBarConstants'
import * as SegmentedBarLayout from '@/render/segmentedBar/SegmentedBarLayout'
import type { Part, PartsLayout } from '@/render/segmentedBar/SegmentedBarParts'
import * as SegmentedBarParts from '@/render/segmentedBar/SegmentedBarParts'
import { COORDS_MAX_X, COORDS_MAX_Y, Layer } from '@/static/constants/Index'
import { HorizontalAlignment, TextAlignment, VerticalAlignment } from '@/static/Enums'
import type SegmentedBarData from '@/types/data/SegmentedBarData'
import type Point from '@/types/Point'
import type ProcessSettings from '@/types/ProcessSettings'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type Sector from '@/types/Sector'
import type SegmentedBarStop from '@/types/SegmentedBarStop'

export default class SegmentedBarProcess extends ChartProcess<SegmentedBarData> {
    private readonly total: number

    private readonly isPercentageMode: boolean

    private readonly bar: RectangleDimensions

    private readonly partsLayout: PartsLayout

    constructor(data: SegmentedBarData, pixel: Point, settings: ProcessSettings, context: ProcessContext) {
        super(data, pixel, settings, context)

        const positiveValues = data.values.filter(value => (value.value ?? 0) > 0)

        this.total = sum(positiveValues, value => value.value ?? 0)
        this.isPercentageMode = !!data.percentageMode
        this.bar = SegmentedBarLayout.getBarBox(this.units, data.leftLabel, data.rightLabel, settings.textContext)
        this.partsLayout = SegmentedBarParts.getParts(
            positiveValues,
            this.bar,
            SegmentedBarParts.getFullBarValue(positiveValues, data.stops, this.isPercentageMode),
            this.units.x(MIN_PART_WIDTH),
        )
    }

    private get parts() {
        return this.partsLayout.parts
    }

    private get barEnd() {
        return this.bar.x + this.bar.width
    }

    private get barRadius() {
        return this.units.x(this.units.toPxY(this.bar.height) / 2)
    }

    private get hasTrack() {
        return this.parts.length === 0 || (this.isPercentageMode && this.total < PERCENT_SCALE)
    }

    isEmpty(): boolean {
        return this.parts.length === 0 && this.data.stops.length === 0
    }

    getData(): ((items: QueueItemsBuilder) => void)[] {
        return [
            (items: QueueItemsBuilder) => {
                if (this.hasTrack) {
                    this.addTrack(items)
                }

                for (const part of this.parts.filter(part => part.box.x < this.barEnd)) {
                    this.addPart(items, part)
                }

                for (const stop of this.data.stops) {
                    this.addStop(items, stop)
                }

                this.addLabel(items, 'segmented-bar-left-label', this.data.leftLabel, TextAlignment.Left)
                this.addLabel(items, 'segmented-bar-right-label', this.data.rightLabel, TextAlignment.Right)
            },
        ]
    }

    private addTrack(items: QueueItemsBuilder) {
        items.rect()
            .position(this.bar.x, this.bar.y)
            .size(this.bar.width, this.bar.height)
            .align(HorizontalAlignment.Left, VerticalAlignment.Top)
            .round(this.barRadius)
            .fill()
            .color(withAlpha(this.theme.text, TRACK_ALPHA))
            .layer(Layer.Base)
            .key('segmented-bar-track')
    }

    private addPart(items: QueueItemsBuilder, { sector, box }: Part) {
        const key = `segmented-bar-part-${ sector.id }`

        const padding = this.units.x(PART_PADDING)
        const visibleWidth = Math.min(box.width, this.barEnd - box.x)

        items.rect()
            .position(box.x, box.y)
            .size(visibleWidth, box.height)
            .align(HorizontalAlignment.Left, VerticalAlignment.Top)
            .clip(this.bar, this.barRadius)
            .fill()
            .color(sector.color)
            .layer(Layer.Data)
            .key(key)
            .hoverGroup(key)
            .monochrome()
            .interact()
            .contextMenu()
            .tooltip(this.valueTooltip(sector, sector.label, this.getPartValueText(sector)))
            .data(SegmentedBarProcess.getItemData(sector))

        if (sector.label && visibleWidth > padding) {
            const label = truncate(
                sector.label,
                this.units.toPxX(visibleWidth - padding),
                PART_FONT_SIZE,
                this.settings.textContext,
            )

            if (label) {
                items.text(label)
                    .position(box.x + padding, box.y + box.height / 2)
                    .size(PART_FONT_SIZE)
                    .align(TextAlignment.Left)
                    .color(contrastTextColor(sector.color))
                    .layer(Layer.Data)
                    .key(`${ key }-label`)
                    .clip(visibleWidth - padding)
            }
        }
    }

    private addStop(items: QueueItemsBuilder, stop: SegmentedBarStop) {
        const key = `segmented-bar-stop-${ stop.id }`

        const width = this.units.x(STOP_WIDTH)
        const height = this.bar.height + this.units.y(STOP_OVERFLOW) * 2
        const outline = { x: this.units.x(STOP_OUTLINE), y: this.units.y(STOP_OUTLINE) }
        const outlinedHalfWidth = width / 2 + outline.x
        const x = clamp(
            SegmentedBarParts.getStopX(stop, this.partsLayout, this.bar),
            this.bar.x + outlinedHalfWidth,
            this.barEnd - outlinedHalfWidth,
        )
        const y = this.bar.y + this.bar.height / 2

        items.rect()
            .position(x, y)
            .size(width + outline.x * 2, height + outline.y * 2)
            .round(this.units.x(STOP_RADIUS + STOP_OUTLINE))
            .fill()
            .color(this.theme.canvasBackground)
            .layer(STOP_LAYER)
            .key(`${ key }-outline`)

        items.rect()
            .position(x, y)
            .size(width, height)
            .round(this.units.x(STOP_RADIUS))
            .fill()
            .color(stop.color)
            .layer(STOP_LAYER)
            .key(key)
            .hoverGroup(key)
            .monochrome()
            .interact()
            .contextMenu()
            .tooltip(this.valueTooltip(stop, stop.label, this.getStopValueText(stop)))
            .data(SegmentedBarProcess.getItemData(stop))
    }

    private addLabel(items: QueueItemsBuilder, key: string, text: string | undefined, alignment: TextAlignment) {
        if (!text) {
            return
        }

        const padding = this.units.x(PADDING_X)
        const x = alignment === TextAlignment.Left ? padding : COORDS_MAX_X - padding
        const available = alignment === TextAlignment.Left ? COORDS_MAX_X - x : x
        const label = truncate(
            text,
            this.units.toPxX(Math.min(COORDS_MAX_X * LABEL_MAX_SHARE, available)),
            LABEL_FONT_SIZE,
            this.settings.textContext,
        )

        items.text(label)
            .position(x, COORDS_MAX_Y / 2)
            .size(LABEL_FONT_SIZE)
            .align(alignment)
            .key(key)
            .clip(COORDS_MAX_X * LABEL_MAX_SHARE)
    }

    private getPartValueText(sector: Sector) {
        return this.isPercentageMode
            ? this.formatPercent(sector.value ?? 0)
            : this.share(sector.value ?? 0, (sector.value ?? 0) / this.total)
    }

    private getStopValueText(stop: SegmentedBarStop) {
        return stop.isPercent || this.isPercentageMode
            ? this.formatPercent(stop.value ?? 0)
            : this.formatValue(stop.value ?? 0)
    }

    private formatPercent(value: number) {
        return formatPercent(value / 100, 0, 1, this.settings.textContext?.locale)
    }
}