import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'
import type ChartViewState from '@/types/ChartViewState'
import type { TreeBarEntry } from '@/types/data/TreeBarData'
import { getCellNumber } from '@/types/data/TreeBarData'
import type TreeBarRow from '@/types/TreeBarRow'

interface SortOptions {
    numberLocale?: string
    locale?: string
}

interface VisibleEntriesOptions extends SortOptions {
    level?: number
}

function isMissing(value: string | number | undefined) {
    return String(value ?? '') === ''
}

export function sortRows(
    rows: TreeBarRow[],
    sortColumn: string | undefined,
    isDescending: boolean | undefined,
    { numberLocale, locale }: SortOptions = {},
): TreeBarRow[] {
    if (sortColumn === undefined) {
        return rows
    }

    const compare = (a: TreeBarRow, b: TreeBarRow) => {
        const first = a.cells?.[sortColumn]
        const second = b.cells?.[sortColumn]

        if (isMissing(first) || isMissing(second)) {
            return +isMissing(first) - +isMissing(second)
        }

        const firstNumber = getCellNumber(first, numberLocale)
        const secondNumber = getCellNumber(second, numberLocale)

        const result = Number.isFinite(firstNumber) && Number.isFinite(secondNumber)
            ? firstNumber - secondNumber
            : String(first).localeCompare(String(second), locale, { numeric: true })

        return isDescending ? -result : result
    }

    return [...rows].sort(compare)
}

export type TreeBarView = Pick<ChartViewState, 'sort' | 'expanded'>

export function getVisibleEntries(
    rows: TreeBarRow[],
    view: TreeBarView,
    { numberLocale, level = 0, locale }: VisibleEntriesOptions = {},
): TreeBarEntry[] {
    return sortRows(rows, view.sort.column, view.sort.isDescending, { numberLocale, locale }).flatMap(node => [
        { node, level },
        ...(view.expanded.has(node) && node.children
            ? getVisibleEntries(node.children, view, { numberLocale, level: level + 1, locale })
            : []),
    ])
}

export function getSortIndicator(
    columnKey: string,
    sortColumn?: string,
    isDescending: boolean | undefined = false,
    texts: Texts = TextResources,
): string {
    if (sortColumn !== columnKey) {
        return ''
    }

    return isDescending ? texts.sortDescending : texts.sortAscending
}