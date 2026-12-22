import Formatter from '@/helpers/Formatter'
import { MAX_SLOT_GAP, SLOT_GAP_RATIO } from '@/render/plot/PlotConstants'
import { PlotAxisType } from '@/static/Enums'
import type PlotPoint from '@/types/PlotPoint'
import type PlotSeries from '@/types/PlotSeries'

export interface Slots {
    values: PlotPoint['x'][]
    index: Map<string, number>
}

export function getSlots(series: PlotSeries[], xType: PlotAxisType): Slots {
    const unique = new Map<string, PlotPoint['x']>()

    for (const item of series) {
        for (const value of item.values) {
            const key = value.x.toString()

            if (!unique.has(key)) {
                unique.set(key, value.x)
            }
        }
    }

    const values = Array.from(unique.values())

    if (xType === PlotAxisType.Date) {
        sortDateValues(values)
    } else if (xType !== PlotAxisType.Text && values.every(value => !Number.isNaN(Number(value)))) {
        values.sort((a, b) => Number(a) - Number(b))
    }

    return { values, index: new Map(values.map((x, i) => [x.toString(), i])) }
}

function sortDateValues(values: PlotPoint['x'][]): void {
    const orderByValue = new Map<PlotPoint['x'], number>()

    for (const value of values) {
        orderByValue.set(value, Formatter.toDate(value).getTime())
    }

    if (values.every(value => !Number.isNaN(orderByValue.get(value) ?? Number.NaN))) {
        values.sort((a, b) => (orderByValue.get(a) ?? Number.NaN) - (orderByValue.get(b) ?? Number.NaN))
    }
}

export function getGap(available: number, count: number): number {
    return Math.min(MAX_SLOT_GAP, available / Math.max(count, 1) * SLOT_GAP_RATIO)
}