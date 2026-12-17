import type { IsDisabled } from '@/types/ChartViewState'
import ChartViewState from '@/types/ChartViewState'
import { getAllTreeBarRows } from '@/types/data/TreeBarData'
import type Data from '@/types/interfaces/Data'
import Sector from '@/types/Sector'
import TreeBarRow from '@/types/TreeBarRow'

type StateData = Partial<Data> & {
    sortColumn?: string
    sortDescending?: boolean
}

export const isDisabledByFlag: IsDisabled = value => !!value.disabled

export function createState(data: StateData = {}) {
    const state = new ChartViewState(isDisabledByFlag)
    const values = data.values ?? []

    const sectors = values.filter((value): value is Sector => value instanceof Sector)
    const rows = values.filter((value): value is TreeBarRow => value instanceof TreeBarRow)

    state.pinned.apply(sectors, sector => sector.pinned)
    state.expanded.apply(getAllTreeBarRows(rows), row => row.expanded)
    state.sort.update(data.sortColumn, data.sortDescending)

    return state
}