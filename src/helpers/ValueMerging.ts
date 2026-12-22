import { getArrayOrEmpty, groupBy } from '@/helpers/Collections'
import type Value from '@/types/base/Value'
import type GaugeData from '@/types/data/GaugeData'
import type PieData from '@/types/data/PieData'
import type PlotData from '@/types/data/PlotData'
import type { TreeValue } from '@/types/data/TreeData'
import type TreeData from '@/types/data/TreeData'
import type PlotPoint from '@/types/PlotPoint'
import { getY } from '@/types/PlotPoint'
import type PlotSeries from '@/types/PlotSeries'
import Sector from '@/types/Sector'

export function mergeSectors(data: PieData | GaugeData): void {
    const enableMerging: unknown = Reflect.get(data, 'enableMerging')

    if (enableMerging === false) {
        return
    }

    data.values = mergeByLabel(data.values, addValue)
}

export function mergeTreeValues(data: TreeData): void {
    const enableMerging: unknown = Reflect.get(data, 'enableMerging')

    if (enableMerging === false) {
        return
    }

    data.values = mergeByLabel(data.values, addTreeValue)

    for (const value of data.values) {
        if (value.sectors) {
            value.sectors = mergeByLabel(value.sectors, addValue)
        }
    }
}

export function mergeSeries(data: PlotData): void {
    if (data.enableMerging) {
        data.values = mergeByLabel(data.values, addPoints)
    }
}

function mergeByLabel<T extends Value>(values: T[], merge: (target: T, source: T) => void) {
    const groups = groupBy(values, value => {
        return value.label === undefined || value.label === '' ? value : value.label
    })

    const merged: T[] = []

    for (const group of groups.values()) {
        const target = group[0]

        for (let i = 1; i < group.length; i++) {
            const source = group[i]

            merge(target, source)
            target.color ||= source.color
        }

        merged.push(target)
    }

    return merged
}

function addValue(target: Value, source: Value) {
    target.value = (target.value ?? 0) + (source.value ?? 0)
}

function addTreeValue(target: TreeValue, source: TreeValue) {
    if (target.sectors?.length || source.sectors?.length) {
        target.sectors = toSectors(target)

        for (const sector of toSectors(source)) {
            target.sectors.push(sector)
        }
    }

    addValue(target, source)
}

function toSectors(value: TreeValue): Value[] {
    if (value.sectors?.length) {
        return value.sectors
    }

    return [new Sector({ label: value.label, value: value.value, color: value.color, data: value.data })]
}

function addPoints(target: PlotSeries, source: PlotSeries) {
    target.values = getArrayOrEmpty<PlotPoint>(target.values)

    const pointsByX = new Map<string, PlotPoint>()

    for (const point of target.values) {
        pointsByX.set(point.x.toString(), point)
    }

    for (const point of getArrayOrEmpty<PlotPoint>(source.values)) {
        const x = point.x.toString()
        const pointAtSameX = pointsByX.get(x)

        if (pointAtSameX) {
            pointAtSameX.y = addY(pointAtSameX, point)
        } else {
            target.values.push(point)
            pointsByX.set(x, point)
        }
    }
}

function addY(first: PlotPoint, second: PlotPoint) {
    const firstY = getY(first)
    const secondY = getY(second)

    return (firstY === null) || (secondY === null) ? firstY ?? secondY : firstY + secondY
}