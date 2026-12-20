import { getLinearTicks, getLogTicksBetween } from '@/helpers/AxisTicks'
import { getDateTicks } from '@/helpers/DateTicks'
import Formatter from '@/helpers/Formatter'
import { CONTINUOUS_TICK_COUNT } from '@/render/plot/PlotConstants'
import { toScaleUnits } from '@/render/plot/PlotScaleUnits'
import type { Slots } from '@/render/plot/PlotSlots'
import { PlotAxisType, PlotScaleType } from '@/static/Enums'

export default class PlotContinuousAxis {
    readonly slotValues: number[]

    readonly ticks: number[]

    readonly minSlotDistance: number

    private readonly isLog: boolean

    private readonly min: number

    private readonly max: number

    private constructor(slotValues: number[], ticks: number[], isLog: boolean) {
        this.slotValues = slotValues
        this.ticks = ticks
        this.isLog = isLog
        this.min = toScaleUnits(slotValues[0], isLog)
        this.max = toScaleUnits(slotValues[slotValues.length - 1], isLog)

        let minSlotDistance = 1

        for (let index = 1; index < slotValues.length; index++) {
            minSlotDistance = Math.min(
                minSlotDistance,
                this.getRatio(slotValues[index]) - this.getRatio(slotValues[index - 1]),
            )
        }

        this.minSlotDistance = minSlotDistance
    }

    static create(slots: Slots, xType: PlotAxisType, xScale: PlotScaleType): PlotContinuousAxis | null {
        if (xScale === PlotScaleType.Category || xType === PlotAxisType.Text) {
            return null
        }

        const isDate = xType === PlotAxisType.Date
        const isLog = xScale === PlotScaleType.Log && !isDate
        const values = slots.values.map(x => isDate ? Formatter.toDate(x).getTime() : Number(x))

        if (values.some(value => !Number.isFinite(value) || isLog && value <= 0)) {
            return null
        }

        const min = values[0]
        const max = values[values.length - 1]

        if (values.length < 2 || min === max) {
            return null
        }

        return new PlotContinuousAxis(values, PlotContinuousAxis.getTicks(min, max, isLog, isDate), isLog)
    }

    private static getTicks(min: number, max: number, isLog: boolean, isDate: boolean) {
        if (isLog) {
            return getLogTicksBetween(min, max)
        }

        return isDate
            ? getDateTicks(min, max, CONTINUOUS_TICK_COUNT)
            : getLinearTicks(min, max, CONTINUOUS_TICK_COUNT)
    }

    getRatio(value: number): number {
        return (toScaleUnits(value, this.isLog) - this.min) / (this.max - this.min)
    }
}