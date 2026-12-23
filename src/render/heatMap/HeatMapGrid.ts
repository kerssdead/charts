import { getIndexMap, maxOf } from '@/helpers/Collections'
import { DEFAULT_RESOLUTION } from '@/render/heatMap/HeatMapConstants'
import type { Extent } from '@/render/heatMap/HeatMapLayout'
import { getResolution } from '@/render/heatMap/HeatMapLayout'
import type HeatMapData from '@/types/data/HeatMapData'
import { isPointData } from '@/types/data/HeatMapData'
import type HeatMapCell from '@/types/HeatMapCell'
import type ItemData from '@/types/ItemData'

export interface GridCell {
    column: number
    row: number
    value: number
    label?: string
    color?: string
    data?: ItemData
}

export interface Grid {
    columns: number
    rows: number
    cells: GridCell[]
    extent: Extent | null
    min: number
    max: number
}

export function getGrid(data: HeatMapData, imageExtent: Extent | null): Grid {
    const extent = getExtent(data) ?? imageExtent

    return isPointData(data) ? getPointGrid(data, extent) : getLabeledGrid(data, extent)
}

export function getExtent({ width, height }: HeatMapData): Extent | null {
    return width && height && width > 0 && height > 0 ? { width, height } : null
}

export function getLabeledGrid(data: HeatMapData, extent: Extent | null): Grid {
    const columns = getIndexMap(data.xLabels)
    const rows = getIndexMap(data.yLabels)

    const cells: GridCell[] = []

    data.values.forEach(cell => {
        const column = columns.get(String(cell.x))
        const row = rows.get(String(cell.y))

        if (column === undefined || row === undefined) {
            return
        }

        cells.push({
            column,
            row,
            value: cell.value ?? 0,
            label: cell.label,
            color: cell.color,
            data: cell.data,
        })
    })

    return { columns: columns.size, rows: rows.size, cells, extent, ...getValueRange(cells) }
}

function getPointGrid(data: HeatMapData, knownExtent: Extent | null): Grid {
    const extent = knownExtent ?? getPointsExtent(data.values)
    const { columns, rows } = getResolution(data.resolution ?? DEFAULT_RESOLUTION, extent)
    const sums = new Map<number, number>()

    for (const point of data.values) {
        const x = Number(point.x)
        const y = Number(point.y)

        if (!isInside(x, y, extent)) {
            continue
        }

        const column = Math.min(columns - 1, Math.floor(x / extent.width * columns))
        const row = Math.min(rows - 1, Math.floor(y / extent.height * rows))
        const index = row * columns + column

        sums.set(index, (sums.get(index) ?? 0) + (point.value ?? 0))
    }

    const cells = Array.from(sums, ([index, value]) => {
        const column = index % columns
        const row = Math.floor(index / columns)

        const xLabel = getRangeLabel(column, columns, extent.width)
        const yLabel = getRangeLabel(row, rows, extent.height)

        return {
            column,
            row,
            value,
            label: `x ${ xLabel }, y ${ yLabel }`,
        }
    })

    return { columns, rows, cells, extent, ...getValueRange(cells) }
}

export function getCellsByIndex({ columns, rows, cells }: Grid): (GridCell | undefined)[] {
    const cellsByIndex: (GridCell | undefined)[] = new Array<GridCell | undefined>(columns * rows)

    for (const cell of cells) {
        cellsByIndex[cell.row * columns + cell.column] = cell
    }

    return cellsByIndex
}

export function getValueRange(cells: GridCell[]): { min: number; max: number } {
    let min = Infinity
    let max = -Infinity

    for (const { value } of cells) {
        min = Math.min(min, value)
        max = Math.max(max, value)
    }

    return { min, max }
}

export function getPointsExtent(points: HeatMapCell[]): Extent {
    let width = 1
    let height = 1

    points.forEach(({ x, y }) => {
        width = Math.max(width, Number(x))
        height = Math.max(height, Number(y))
    })

    return { width, height }
}

function getRangeLabel(index: number, count: number, size: number) {
    const start = roundCoordinate(index * size / count)
    const end = roundCoordinate((index + 1) * size / count)

    return `${ start }–${ end }`
}

export function roundCoordinate(value: number): number {
    return Number(value.toFixed(2))
}

export function isInside(x: number, y: number, extent: Extent): boolean {
    return x >= 0 && y >= 0 && x <= extent.width && y <= extent.height
}