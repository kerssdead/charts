import Formatter from '@/helpers/Formatter'
import { PlotAxisType } from '@/static/Enums'
import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'
import type Value from '@/types/base/Value'
import type { IsDisabled } from '@/types/ChartViewState'
import type HeatMapData from '@/types/data/HeatMapData'
import { isPointData } from '@/types/data/HeatMapData'
import type PlotData from '@/types/data/PlotData'
import type TreeBarData from '@/types/data/TreeBarData'
import { flattenTreeBarRows, getCellNumber, getTreeBarTotal } from '@/types/data/TreeBarData'
import { getY } from '@/types/PlotPoint'
import type TableData from '@/types/TableData'
import type TableHeaderValue from '@/types/TableHeaderValue'
import type TreeBarRow from '@/types/TreeBarRow'

export function getValueRows<T extends Value>(
    values: T[],
    isDisabled: IsDisabled,
    getValue: (value: T) => number = value => value.value ?? 0,
    texts: Texts = TextResources,
): TableData {
    const key = texts.value

    return {
        headers: [{ value: key, display: key }],
        values: values.map(value => ({
            name: value.label ?? '',
            color: value.color,
            disabled: isDisabled(value),
            values: new Map([[key, getValue(value)]]),
        })),
    }
}

export function getPlotRows(
    data: PlotData,
    isDisabled: IsDisabled,
    _texts: Texts = TextResources,
    locale?: string,
): TableData {
    const headers = new Map<string, TableHeaderValue>()

    const values = data.values.map(series => {
        const seriesValues = new Map<string, number>()

        for (const value of series.values) {
            const key = value.x.toString()

            const y = getY(value)

            if ((y !== null)) {
                seriesValues.set(key, y)
            }

            if (!headers.has(key)) {
                headers.set(key, { value: key, display: Formatter.axis(value.x, data.xType, locale) })
            }
        }

        return { name: series.label, color: series.color, disabled: isDisabled(series), values: seriesValues }
    })

    const uniqueHeaders = [...headers.values()]

    const order = (x: string) => data.xType === PlotAxisType.Date ? Formatter.toDate(x).getTime() : Number(x)

    if (data.xType !== PlotAxisType.Text && uniqueHeaders.every(header => !Number.isNaN(order(header.value)))) {
        uniqueHeaders.sort((a, b) => order(a.value) - order(b.value))
    }

    return { headers: uniqueHeaders, values }
}

export function getTreeBarRows(
    data: TreeBarData,
    isDisabled: IsDisabled,
    texts: Texts = TextResources,
): TableData {
    const columns = data.columns ?? []
    const entries = flattenTreeBarRows(data.values)
    const nodes = entries.map(({ node }) => node)
    const getCellValue = (row: TreeBarRow, key: string) => getCellNumber(row.cells?.[key], data.numberLocale) || 0

    const table: TableData = columns.length > 0
        ? {
            headers: columns.map(column => ({ value: column.key, display: column.title })),
            values: nodes.map(row => ({
                name: row.label,
                color: row.color,
                disabled: isDisabled(row),
                values: new Map(columns.map(column => [column.key, getCellValue(row, column.key)])),
            })),
        }
        : getValueRows(nodes, isDisabled, getTreeBarTotal, texts)

    for (const [index, row] of table.values.entries()) {
        row.name = row.name.replace(/\n/g, ' ')
        row.level = entries[index].level
    }

    return table
}

export function getHeatMapRows(
    data: HeatMapData,
    isDisabled: IsDisabled,
    texts: Texts = TextResources,
): TableData {
    if (isPointData(data)) {
        return getValueRows(data.values, isDisabled, undefined, texts)
    }

    const rows = new Map(data.yLabels.map(label => [label, new Map<string, number>()]))

    for (const cell of data.values) {
        rows.get(String(cell.y))?.set(String(cell.x), cell.value ?? 0)
    }

    return {
        headers: data.xLabels.map(label => ({ value: label, display: label })),
        values: [...rows].map(([name, values]) => ({ name, color: data.color, disabled: false, values })),
    }
}