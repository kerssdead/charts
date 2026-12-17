import type Value from '@/types/base/Value'
import type Sector from '@/types/Sector'
import SortState from '@/types/SortState'
import ToggleSet from '@/types/ToggleSet'
import type TreeBarRow from '@/types/TreeBarRow'

export type IsDisabled = (value: Value) => boolean

export default class ChartViewState {
    readonly pinned = new ToggleSet<Sector>()

    readonly expanded = new ToggleSet<TreeBarRow>()

    readonly sort = new SortState()

    constructor(readonly isDisabled: IsDisabled) {
    }
}