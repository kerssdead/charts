import TableColumnHighlight from '@/export/TableColumnHighlight'
import { asNumberCell, cell, div } from '@/export/TableElements'
import { getMatchingValues } from '@/export/TableQueries'
import TableSorting from '@/export/TableSorting'
import { getTotals } from '@/export/TableTotals'
import Formatter, { DEFAULT_DECIMALS } from '@/helpers/Formatter'
import { formatPercent } from '@/helpers/Percent'
import { AriaRole, Attribute, TableClasses, Tag } from '@/static/Enums'
import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'
import type TableData from '@/types/TableData'
import type TableHeaderValue from '@/types/TableHeaderValue'
import type TableValue from '@/types/TableValue'

function formatValue(value: number, header: TableHeaderValue, decimals: number | undefined, locale?: string) {
    const text = Formatter.number(value, decimals, locale)

    if (header.percent) {
        return formatPercent(
            value / 100,
            decimals ?? DEFAULT_DECIMALS,
            decimals ?? DEFAULT_DECIMALS,
            locale,
        )
    }

    return text
}

function nameCell(value: TableValue) {
    const element = div(undefined, [], AriaRole.RowHeader)

    element.title = value.name

    if (value.level) {
        element.style.setProperty('--o-level', String(value.level))
    }

    if (value.color) {
        const swatch = document.createElement(Tag.Span)

        swatch.classList.add(TableClasses.Swatch)
        swatch.setAttribute(Attribute.AriaHidden, 'true')
        swatch.style.color = value.color

        element.append(swatch)
    }

    element.append(value.name)

    return element
}

export default class TableView {
    readonly element: HTMLElement

    private readonly rowElements: HTMLElement[] = []

    private totalElements: HTMLElement[] = []

    constructor(
        private readonly data: TableData,
        private readonly decimals?: number,
        private readonly texts: Texts = TextResources,
        private readonly locale?: string,
    ) {
        this.element = this.build()
    }

    filter(query: string): void {
        const matching = getMatchingValues(this.data.values, query)

        for (const [index, rowElement] of this.rowElements.entries()) {
            rowElement.hidden = !matching.has(this.data.values[index])
        }

        this.showTotals(this.data.values.filter(value => matching.has(value)))
    }

    private build() {
        const table = div(TableClasses.Table, [], AriaRole.Table)
        const headerRow = this.buildHeaderRow()

        table.style.setProperty('--o-value-columns', String(Math.max(this.data.headers.length, 1)))

        if (this.data.headers.length === 0 || this.data.values.length === 0) {
            table.append(headerRow, this.buildEmptyBody())

            return table
        }

        for (const row of this.data.values) {
            this.rowElements.push(this.buildRow(row))
        }

        const body = div(TableClasses.Body, this.rowElements, AriaRole.RowGroup)

        table.append(headerRow, body, this.buildFooterRow())

        TableSorting.attach(headerRow, body, this.data, this.rowElements)
        TableColumnHighlight.attach(table)

        return table
    }

    private buildHeaderRow() {
        return div(TableClasses.Header, [
            cell(this.texts.name, AriaRole.ColumnHeader),
            ...this.data.headers.map(header => asNumberCell(cell(header.display, AriaRole.ColumnHeader))),
        ], AriaRole.Row)
    }

    private buildEmptyBody() {
        const empty = cell(this.texts.noData)

        empty.classList.add(TableClasses.Empty)

        return div(TableClasses.Body, [div(TableClasses.Row, [empty], AriaRole.Row)], AriaRole.RowGroup)
    }

    private buildRow(row: TableValue) {
        const valueCell = (header: TableHeaderValue) => {
            const value = row.values.get(header.value)

            return asNumberCell(cell(value === undefined ? '' : formatValue(value, header, this.decimals, this.locale)))
        }

        const element = div(TableClasses.Row, [nameCell(row), ...this.data.headers.map(valueCell)], AriaRole.Row)

        if (row.disabled) {
            element.classList.add(TableClasses.Disabled)
        }

        return element
    }

    private buildFooterRow() {
        this.totalElements = this.data.headers.map(() => asNumberCell(cell('')))

        this.showTotals(this.data.values)

        return div(
            TableClasses.Footer,
            [cell(this.texts.total, AriaRole.RowHeader), ...this.totalElements],
            AriaRole.Row,
        )
    }

    private showTotals(values: TableValue[]) {
        const totals = getTotals({ headers: this.data.headers, values })

        for (const [index, element] of this.totalElements.entries()) {
            const total = formatValue(totals[index], this.data.headers[index], this.decimals, this.locale)

            element.textContent = total
            element.title = `${ this.texts.total }: ${ total }`
        }
    }
}