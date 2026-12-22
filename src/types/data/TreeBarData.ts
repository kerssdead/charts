import { sum } from '@/helpers/Collections'
import { parseNumber } from '@/helpers/Numbers'
import type ChartViewState from '@/types/ChartViewState'
import type Data from '@/types/interfaces/Data'
import type TreeBarRow from '@/types/TreeBarRow'

export interface TreeBarColumn {
    key: string
    title: string
}

export default interface TreeBarData extends Data {
    values: TreeBarRow[]
    columns?: TreeBarColumn[]
    sortColumn?: string
    sortDescending?: boolean
    numberLocale?: string
}

export interface TreeBarEntry {
    node: TreeBarRow
    level: number
}

function visitRows(
    rows: TreeBarRow[] | undefined,
    visit: (node: TreeBarRow, level: number) => void,
    isOpen: (node: TreeBarRow) => boolean = () => true,
    level = 0,
) {
    rows?.forEach(node => {
        visit(node, level)

        if (isOpen(node)) {
            visitRows(node.children, visit, isOpen, level + 1)
        }
    })
}

export function flattenTreeBarRows(
    rows: TreeBarRow[] | undefined,
    isOpen: (node: TreeBarRow) => boolean = () => true,
    level = 0,
): TreeBarEntry[] {
    const entries: TreeBarEntry[] = []

    visitRows(rows, (node, level) => entries.push({ node, level }), isOpen, level)

    return entries
}

export function getAllTreeBarRows(rows?: TreeBarRow[]): TreeBarRow[] {
    const result: TreeBarRow[] = []

    visitRows(rows, node => result.push(node))

    return result
}

export function applyTreeBarViewState(data: TreeBarData, state: ChartViewState): void {
    state.expanded.apply(getAllTreeBarRows(data.values), row => row.expanded)
    state.sort.update(data.sortColumn, data.sortDescending)
}

export function colorTreeBarRows(rows: TreeBarRow[] | undefined, color: string): void {
    for (const row of rows ?? []) {
        row.color ||= color

        for (const part of (row as Partial<TreeBarRow>).parts ?? []) {
            part.color ||= row.color
        }

        colorTreeBarRows(row.children, row.color)
    }
}

export function getTreeBarTotal(row: TreeBarRow): number {
    return sum(row.parts, part => Math.max(part.value ?? 0, 0))
}

export function getCellNumber(value: string | number | undefined, numberLocale?: string): number {
    return typeof value === 'number' ? value : parseNumber(value, numberLocale)
}