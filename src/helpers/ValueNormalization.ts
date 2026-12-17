import { getArrayOrEmpty } from '@/helpers/Collections'
import { normalizeColor } from '@/helpers/Color'
import { parseEnumInput } from '@/helpers/EnumInput'
import Formatter from '@/helpers/Formatter'
import { parseNumber } from '@/helpers/Numbers'
import { PlotAxisType, PlotScaleType } from '@/static/Enums'
import TextResources from '@/static/TextResources'
import type Value from '@/types/base/Value'
import type HeatMapData from '@/types/data/HeatMapData'
import { isPointData } from '@/types/data/HeatMapData'
import type PlotData from '@/types/data/PlotData'
import type SegmentedBarData from '@/types/data/SegmentedBarData'
import type TreeData from '@/types/data/TreeData'
import type { TreeValue } from '@/types/data/TreeData'
import type PlotPoint from '@/types/PlotPoint'
import type PlotSeries from '@/types/PlotSeries'
import type TreeBarRow from '@/types/TreeBarRow'

function toNumber<T>(value: T, numberLocale: string | undefined) {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : null
    }

    if (typeof value !== 'string') {
        return value
    }

    const number = value === '' ? Number.NaN : parseNumber(value, numberLocale)

    return Number.isFinite(number) ? number : null
}

export function normalizeValues(
    values?: Value[],
    numberLocale?: string,
    scope?: Element,
): void {
    for (const value of values ?? []) {
        value.value = toNumber(value.value, numberLocale)

        if (value.color) {
            value.color = normalizeColor(value.color, scope)
        }
    }
}

export function normalizeSeries(data: PlotData, numberLocale?: string, scope?: Element): void {
    data.xType = parseEnumInput(PlotAxisType, data.xType) ?? PlotAxisType.Number
    data.xScale = parseEnumInput(PlotScaleType, data.xScale)
    data.yScale = parseEnumInput(PlotScaleType, data.yScale)

    normalizeValues(data.values, numberLocale, scope)

    for (const series of getArrayOrEmpty<PlotSeries>(data.values)) {
        const sourcePoints: unknown = Reflect.get(series, 'values')

        if (!Array.isArray(sourcePoints)) {
            continue
        }

        series.values = (sourcePoints as PlotPoint[]).filter(point => {
            const x: unknown = Reflect.get(point, 'x')

            return x !== undefined && x !== null
        })

        for (const point of series.values) {
            point.y = toNumber(point.y, numberLocale) ?? null

            if (String(point.x) === '') {
                point.x = TextResources.noLabel
            }
        }
    }

    normalizeDates(data)
}

function normalizeDates(data: PlotData) {
    if (data.xType !== PlotAxisType.Date) {
        return
    }

    for (const series of getArrayOrEmpty<PlotSeries>(data.values)) {
        for (const point of getArrayOrEmpty<PlotPoint>(series.values)) {
            const date = Formatter.toDate(point.x)

            if (!Number.isNaN(date.getTime())) {
                point.x = date.toISOString()
            }
        }
    }
}

export function normalizeTreeValues(data: TreeData, numberLocale?: string, scope?: Element): void {
    normalizeValues(data.values, numberLocale, scope)

    for (const value of getArrayOrEmpty<TreeValue>(data.values)) {
        normalizeValues(value.sectors, numberLocale, scope)
    }
}

export function normalizeSegmentedBar(
    data: SegmentedBarData,
    numberLocale?: string,
    scope?: Element,
): void {
    normalizeValues(data.values, numberLocale, scope)
    normalizeValues(data.stops, numberLocale, scope)
}

export function normalizeTreeBarRows(
    rows?: TreeBarRow[],
    numberLocale?: string,
    scope?: Element,
): void {
    normalizeValues(rows, numberLocale, scope)

    for (const row of rows ?? []) {
        normalizeValues(row.parts, numberLocale, scope)
        normalizeTreeBarRows(row.children, numberLocale, scope)
    }
}

export function normalizeHeatMap(data: HeatMapData, numberLocale?: string, scope?: Element): void {
    normalizeValues(data.values, numberLocale, scope)

    if (data.color) {
        data.color = normalizeColor(data.color, scope)
    }

    if (data.colors) {
        data.colors = data.colors.map(color => normalizeColor(color, scope))
    }

    data.radius = toNumber(data.radius, numberLocale) ?? undefined
    data.width = toNumber(data.width, numberLocale) ?? undefined
    data.height = toNumber(data.height, numberLocale) ?? undefined
    data.opacity = toNumber(data.opacity, numberLocale) ?? undefined

    if (isPointData(data)) {
        normalizeHeatMapPoints(data, numberLocale)

        return
    }

    const cells = new Map(data.values.filter(cell => Number.isFinite(cell.value))
        .map(cell => [JSON.stringify([cell.x, cell.y]), cell]))

    data.xLabels = getLabels(data.xLabels, [...cells.values()].map(cell => String(cell.x)))
    data.yLabels = getLabels(data.yLabels, [...cells.values()].map(cell => String(cell.y)))

    const xs = new Set(data.xLabels)
    const ys = new Set(data.yLabels)

    data.values = [...cells.values()].filter(cell => xs.has(String(cell.x)) && ys.has(String(cell.y)))
}

function getLabels(input: unknown, fallback: string[]): string[] {
    const labels = Array.isArray(input) ? input.map((label: unknown) => String(label)) : fallback

    return [...new Set(labels)]
}

function normalizeHeatMapPoints(data: HeatMapData, numberLocale: string | undefined) {
    for (const point of data.values) {
        point.x = toNumber(point.x, numberLocale) as number
        point.y = toNumber(point.y, numberLocale) as number
    }

    data.values = data.values.filter(point => [point.value, point.x, point.y].every(Number.isFinite))
}