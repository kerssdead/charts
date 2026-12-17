import { getTotals } from '@/export/TableTotals'
import TextResources from '@/static/TextResources'
import type TableData from '@/types/TableData'
import type TableValue from '@/types/TableValue'

export function toTabSeparatedText(table: TableData): string {
    const clean = (value: string) => value.replace(/[\t\r\n]+/g, ' ')
    const getCells = (row: TableValue) => table.headers.map(header => String(row.values.get(header.value) ?? ''))

    const lines = [
        ['', ...table.headers.map(header => clean(header.display))],
        ...table.values.map(row => [clean(row.name), ...getCells(row)]),
        [TextResources.total, ...getTotals(table).map(total => String(total))],
    ]

    return lines.map(line => line.join('\t')).join('\n')
}