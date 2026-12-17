import fail from '@/helpers/Errors'
import type PlotContinuousAxis from '@/render/plot/PlotContinuousAxis'
import PlotContinuousSlotLayout from '@/render/plot/PlotContinuousSlotLayout'
import PlotEvenSlotLayout from '@/render/plot/PlotEvenSlotLayout'
import type { PlotExtent } from '@/render/plot/PlotExtent'
import type PlotSlotLayout from '@/render/plot/PlotSlotLayout'
import type { Slots } from '@/render/plot/PlotSlots'
import { ErrorType } from '@/static/Enums'
import type PlotPoint from '@/types/PlotPoint'

export default class PlotCategoryScale {
    readonly slots: Slots

    readonly isContinuous: boolean

    private readonly layout: PlotSlotLayout

    private constructor(
        slots: Slots,
        { start, length, direction }: PlotExtent,
        continuousAxis: PlotContinuousAxis | null,
    ) {
        this.slots = slots
        this.isContinuous = (continuousAxis !== null)
        this.layout = continuousAxis
            ? new PlotContinuousSlotLayout(continuousAxis, start, length, direction)
            : new PlotEvenSlotLayout(slots, start, length, direction)
    }

    static fromBottom(
        slots: Slots,
        bottom: number,
        height: number,
        continuousAxis: PlotContinuousAxis | null = null,
    ): PlotCategoryScale {
        return new PlotCategoryScale(slots, { start: bottom, length: height, direction: -1 }, continuousAxis)
    }

    static fromLeft(
        slots: Slots,
        left: number,
        width: number,
        continuousAxis: PlotContinuousAxis | null = null,
    ): PlotCategoryScale {
        return new PlotCategoryScale(slots, { start: left, length: width, direction: 1 }, continuousAxis)
    }

    get count(): number {
        return this.slots.values.length
    }

    get step(): number {
        return this.layout.step
    }

    get gap(): number {
        return this.layout.gap
    }

    get labelValues(): (string | number | Date)[] {
        return this.layout.labelValues
    }

    get minLabelDistance(): number {
        return this.layout.minLabelDistance
    }

    getLabelCoordinate(index: number): number {
        return this.layout.getLabelCoordinate(index)
    }

    getSlot(value: PlotPoint): number {
        return this.slots.index.get(value.x.toString()) ?? fail(ErrorType.UnknownPlotSlot)
    }

    getSlotStart(slot: number): number {
        return this.layout.getSlotStart(slot)
    }

    getSlotCenter(slot: number): number {
        return this.layout.getSlotCenter(slot)
    }
}