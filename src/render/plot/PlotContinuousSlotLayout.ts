import { MAX_SLOT_GAP, SLOT_GAP_RATIO } from '@/render/plot/PlotConstants'
import type PlotContinuousAxis from '@/render/plot/PlotContinuousAxis'
import type PlotSlotLayout from '@/render/plot/PlotSlotLayout'

export default class PlotContinuousSlotLayout implements PlotSlotLayout {
    readonly step: number

    readonly gap: number

    private readonly padding: number

    constructor(
        private readonly axis: PlotContinuousAxis,
        private readonly start: number,
        private readonly length: number,
        private readonly direction: number,
    ) {
        const distance = axis.minSlotDistance
        const spacing = distance * length / (1 + distance)

        this.gap = Math.min(MAX_SLOT_GAP, spacing * SLOT_GAP_RATIO)
        this.step = spacing - this.gap
        this.padding = spacing / 2
    }

    get labelValues(): number[] {
        return this.axis.ticks
    }

    get minLabelDistance(): number {
        const ticks = this.axis.ticks

        return ticks.slice(1).reduce(
            (min, tick, i) => Math.min(min, Math.abs(this.getCoordinate(tick) - this.getCoordinate(ticks[i]))),
            this.length,
        )
    }

    getLabelCoordinate(index: number): number {
        return this.getCoordinate(this.axis.ticks[index])
    }

    getSlotStart(slot: number): number {
        return this.getSlotCenter(slot) - this.direction * this.step / 2
    }

    getSlotCenter(slot: number): number {
        return this.getCoordinate(this.axis.slotValues[slot])
    }

    private getCoordinate(x: number) {
        const ratio = this.axis.getRatio(x)

        return this.start + this.direction * (this.padding + ratio * (this.length - 2 * this.padding))
    }
}