import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import { getArrayOrEmpty } from '@/helpers/Collections'
import { normalizeColor } from '@/helpers/Color'
import { parseEnumInput } from '@/helpers/EnumInput'
import Formatter from '@/helpers/Formatter'
import { parseNumber } from '@/helpers/Numbers'
import { PlotAxisType, PlotScaleType } from '@/static/Enums'
import type { TextResources as Texts } from '@/static/TextResources'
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

export interface ValueNormalizationOptions {
    scope?: Element
    texts?: Texts
    canvasFactory?: CanvasFactory
}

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
    canvasFactory: CanvasFactory = getCanvasFactory(),
): void {
    for (const value of values ?? []) {
        value.value = toNumber(value.value, numberLocale)

        if (value.color) {
            value.color = normalizeColor(value.color, scope, canvasFactory)
        }
    }
}

export function normalizeSeries(
    data: PlotData,
    numberLocale?: string,
    { scope, texts = TextResources, canvasFactory = getCanvasFactory() }: ValueNormalizationOptions = {},
): void {
    data.xType = parseEnumInput(PlotAxisType, data.xType) ?? PlotAxisType.Number
    data.xScale = parseEnumInput(PlotScaleType, data.xScale)
    data.yScale = parseEnumInput(PlotScaleType, data.yScale)

    normalizeValues(data.values, numberLocale, scope, canvasFactory)

    for (const series of getArrayOrEmpty<PlotSeries>(data.values)) {
        const sourcePoints: unknown = Reflect.get(series, 'values')

        if (Array.isArray(sourcePoints)) {
            const points = sourcePoints as PlotPoint[]

            normalizeSeriesPoints(points, numberLocale, texts.noLabel)
            series.values = points
        }
    }

    normalizeDates(data)
}

function normalizeSeriesPoints(points: PlotPoint[], numberLocale: string | undefined, noLabel: string): void {
    let nextIndex = 0

    for (let index = 0; index < points.length; index++) {
        if (!(index in points)) {
            continue
        }

        const point = points[index]
        const x: unknown = Reflect.get(point, 'x')

        if (x === undefined || x === null) {
            continue
        }

        point.y = toNumber(point.y, numberLocale) ?? null

        if (String(point.x) === '') {
            point.x = noLabel
        }

        points[nextIndex++] = point
    }

    points.length = nextIndex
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

export function normalizeTreeValues(
    data: TreeData,
    numberLocale?: string,
    { scope, canvasFactory = getCanvasFactory() }: ValueNormalizationOptions = {},
): void {
    normalizeValues(data.values, numberLocale, scope, canvasFactory)

    for (const value of getArrayOrEmpty<TreeValue>(data.values)) {
        normalizeValues(value.sectors, numberLocale, scope, canvasFactory)
    }
}

export function normalizeSegmentedBar(
    data: SegmentedBarData,
    numberLocale?: string,
    { scope, canvasFactory = getCanvasFactory() }: ValueNormalizationOptions = {},
): void {
    normalizeValues(data.values, numberLocale, scope, canvasFactory)
    normalizeValues(data.stops, numberLocale, scope, canvasFactory)
}

export function normalizeTreeBarRows(
    rows?: TreeBarRow[],
    numberLocale?: string,
    { scope, canvasFactory = getCanvasFactory() }: ValueNormalizationOptions = {},
): void {
    normalizeValues(rows, numberLocale, scope, canvasFactory)

    for (const row of rows ?? []) {
        normalizeValues(row.parts, numberLocale, scope, canvasFactory)
        normalizeTreeBarRows(row.children, numberLocale, { scope, canvasFactory })
    }
}

export function normalizeHeatMap(
    data: HeatMapData,
    numberLocale?: string,
    { scope, canvasFactory = getCanvasFactory() }: ValueNormalizationOptions = {},
): void {
    normalizeValues(data.values, numberLocale, scope, canvasFactory)

    if (data.color) {
        data.color = normalizeColor(data.color, scope, canvasFactory)
    }

    if (data.colors) {
        data.colors = data.colors.map(color => normalizeColor(color, scope, canvasFactory))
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