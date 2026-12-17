import type Value from '@/types/base/Value'

export function getGroupKey(value: Value, isShared: boolean): string {
    return isShared ? `${ String(value.label) }-${ String(value.labelIndex) }` : value.id
}