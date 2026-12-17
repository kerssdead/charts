import type Value from '@/types/base/Value'
import PlotSeries from '@/types/PlotSeries'
import Sector from '@/types/Sector'
import TreeBarRow from '@/types/TreeBarRow'

export function getPlotSeries(value: Value): PlotSeries {
    if (!(value instanceof PlotSeries)) {
        throw new TypeError('Expected plot series data')
    }

    return value
}

export function getSector(value: Value): Sector {
    if (!(value instanceof Sector)) {
        throw new TypeError('Expected sector data')
    }

    return value
}

export function getTreeBarRow(value: Value): TreeBarRow {
    if (!(value instanceof TreeBarRow)) {
        throw new TypeError('Expected tree bar row data')
    }

    return value
}