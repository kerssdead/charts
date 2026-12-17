import { sortTableValues } from '@/export/TableQueries'
import { Attribute, Events, SortDirection, TableClasses, Tag } from '@/static/Enums'
import type TableData from '@/types/TableData'
import type TableValue from '@/types/TableValue'

export function getNextSortDirection(direction: SortDirection): SortDirection {
    switch (direction) {
        case SortDirection.None:
            return SortDirection.Ascending

        case SortDirection.Ascending:
            return SortDirection.Descending

        case SortDirection.Descending:
            return SortDirection.None

        default:
            return SortDirection.None
    }
}

const TableSorting = {
    attach(header: HTMLElement, body: HTMLElement, data: TableData, rows: HTMLElement[]): void {
        const rowByValue = new Map<TableValue, HTMLElement>(
            data.values.map((value, index) => [value, rows[index]]),
        )
        const columns = [undefined, ...data.headers.map(header => header.value)]
        const headerCells = [...header.children] as HTMLElement[]

        let sortedCell: HTMLElement | undefined
        let direction = SortDirection.None

        for (const [index, cell] of headerCells.entries()) {
            cell.classList.add(TableClasses.Sortable)
            cell.setAttribute(Attribute.AriaSort, SortDirection.None)

            const button = document.createElement(Tag.Button)

            button.type = 'button'
            button.classList.add(TableClasses.SortButton)
            button.textContent = cell.textContent
            cell.textContent = ''
            cell.append(button)

            button.addEventListener(Events.Click, () => {
                direction = cell === sortedCell ? getNextSortDirection(direction) : SortDirection.Ascending
                sortedCell = cell

                for (const other of headerCells) {
                    other.setAttribute(Attribute.AriaSort, other === cell ? direction : SortDirection.None)
                }

                for (const value of sortTableValues(data.values, columns[index], direction)) {
                    const row = rowByValue.get(value)

                    if (row) {
                        body.append(row)
                    }
                }
            })
        }
    },
}

export default TableSorting