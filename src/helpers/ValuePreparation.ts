import { parseEnumInput } from '@/helpers/EnumInput'
import { LineDrawMode, PlotType } from '@/static/Enums'
import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'
import Value from '@/types/base/Value'
import type HeatMapData from '@/types/data/HeatMapData'
import { isPointData } from '@/types/data/HeatMapData'
import type PlotData from '@/types/data/PlotData'
import type SegmentedBarData from '@/types/data/SegmentedBarData'
import type TreeBarData from '@/types/data/TreeBarData'
import HeatMapCell from '@/types/HeatMapCell'
import type Data from '@/types/interfaces/Data'
import PlotSeries from '@/types/PlotSeries'
import Sector from '@/types/Sector'
import SegmentedBarStop from '@/types/SegmentedBarStop'
import TreeBarRow from '@/types/TreeBarRow'

function createValuePreparer(texts: Texts) {
    const counts = new Map<string, number>()

    return <T extends Value>(value: T, hasDefaultLabel = true) => {
        if (hasDefaultLabel && (value.label === undefined || value.label === '')) {
            value.label = texts.noLabel
        }

        const label = value.label ?? ''
        const count = counts.get(label) ?? 0

        counts.set(label, count + 1)

        value.labelIndex = count
        const id: unknown = Reflect.get(value, 'id')

        if (id === null || id === undefined || id === '') {
            value.id = `${ label }-${ String(count) }`
        }

        return value
    }
}

export function prepareSectors(data: Data, _numberLocale?: string, texts: Texts = TextResources): void {
    const prepare = createValuePreparer(texts)

    data.values = ((data as Partial<Data>).values ?? [])
        .map(value => prepare(value instanceof Value ? value : new Sector(value)))
}

export function prepareSeries(data: PlotData, _numberLocale?: string, texts: Texts = TextResources): void {
    const prepare = createValuePreparer(texts)

    data.values = ((data as Partial<PlotData>).values ?? []).map(value => {
        const series = value instanceof Value ? value : new PlotSeries(value)

        series.type = parseEnumInput(PlotType, series.type) ?? PlotType.Line
        series.drawMode = parseEnumInput(LineDrawMode, series.drawMode)

        return prepare(series)
    })
}

export function prepareSegmentedBar(
    data: SegmentedBarData,
    numberLocale: string | undefined,
    texts: Texts = TextResources,
): void {
    const prepare = createValuePreparer(texts)

    const toStop = (stop: SegmentedBarStop) => {
        return stop instanceof Value ? stop : new SegmentedBarStop(stop, numberLocale)
    }

    data.values = ((data as Partial<SegmentedBarData>).values ?? [])
        .map(value => prepare(value instanceof Value ? value : new Sector(value), false))
    data.stops = ((data as Partial<SegmentedBarData>).stops ?? []).map(stop => prepare(toStop(stop), false))
}

export function prepareTreeBarRows(
    data: TreeBarData,
    numberLocale: string | undefined,
    texts: Texts = TextResources,
): void {
    const prepare = createValuePreparer(texts)

    const prepareRow = (value: TreeBarRow): TreeBarRow => {
        const row = prepare(value instanceof TreeBarRow ? value : new TreeBarRow(value))

        row.parts = ((row as Partial<TreeBarRow>).parts ?? []).map(part => {
            return prepare(part instanceof Value ? part : new Sector(part), false)
        })
        row.children = row.children?.map(prepareRow)

        return row
    }

    data.values = ((data as Partial<TreeBarData>).values ?? []).map(prepareRow)
    data.numberLocale = numberLocale
}

export function prepareHeatMapCells(
    data: HeatMapData,
    _numberLocale?: string,
    _texts: Texts = TextResources,
): void {
    data.values = ((data as Partial<HeatMapData>).values ?? []).map(value => {
        const cell = value instanceof Value ? value : new HeatMapCell(value)

        if (!isPointData(data)) {
            cell.x = String(cell.x)
            cell.y = String(cell.y)
        }

        const defaultLabel = isPointData(data)
            ? `x ${ String(cell.x) }, y ${ String(cell.y) }`
            : `${ String(cell.y) } / ${ String(cell.x) }`

        cell.label ??= defaultLabel
        const id: unknown = Reflect.get(cell, 'id')

        if (id === null || id === undefined || id === '') {
            cell.id = `${ String(cell.x) }|${ String(cell.y) }`
        }

        return cell
    })
}