import { sum } from '@/helpers/Collections'
import type Value from '@/types/base/Value'
import type Data from '@/types/interfaces/Data'

export type TreeValue = Value & {
    sectors?: Value[]
}

export default interface TreeData extends Data {
    values: TreeValue[]
    padding: number
    gap: number
    enableMerging: boolean
}

export function getTreeSum(value: TreeValue): number {
    return value.sectors?.length
        ? sum(value.sectors, ({ value }) => value && value > 0 ? value : 0)
        : value.value ?? 0
}