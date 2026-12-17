import type { Diffusion } from '@/helpers/FieldBlur'
import { diffuse } from '@/helpers/FieldBlur'
import { clamp } from '@/helpers/Geometry'
import { DEFAULT_RADIUS_CELLS, DEFAULT_RESOLUTION } from '@/render/heatMap/HeatMapConstants'
import type { Grid, GridCell } from '@/render/heatMap/HeatMapGrid'
import { getCellsByIndex, getExtent, getLabeledGrid, getPointsExtent, isInside } from '@/render/heatMap/HeatMapGrid'
import type { Extent } from '@/render/heatMap/HeatMapLayout'
import { getResolution } from '@/render/heatMap/HeatMapLayout'
import type HeatMapData from '@/types/data/HeatMapData'
import { isPointData } from '@/types/data/HeatMapData'
import type { FieldViewport, ViewportField } from '@/types/FieldRenderData'
import type HeatMapCell from '@/types/HeatMapCell'

export interface Field {
    columns: number
    rows: number
    values: Float32Array
    min: number
    max: number
    extent: Extent | null
    cells?: (GridCell | undefined)[]
    diffusion?: Diffusion
    viewport?: FieldViewport
}

export function getField(data: HeatMapData, imageExtent: Extent | null): Field {
    const extent = getExtent(data) ?? imageExtent

    return isPointData(data) ? getPointField(data, extent) : getLabeledField(data, extent)
}

function getLabeledField(data: HeatMapData, knownExtent: Extent | null): Field {
    const grid = getLabeledGrid(data, knownExtent)
    const { columns, rows, extent, min, max } = grid
    const cells = getCellsByIndex(grid)
    const values = Float32Array.from(cells, cell => cell?.value ?? 0)

    return { columns, rows, values, min, max, extent, cells }
}

function getPointField(data: HeatMapData, knownExtent: Extent | null): Field {
    const extent = knownExtent ?? getPointsExtent(data.values)
    const { columns, rows } = getResolution(data.resolution ?? DEFAULT_RESOLUTION, extent)
    const stepX = extent.width / columns
    const stepY = extent.height / rows
    const radius = data.radius && data.radius > 0 ? data.radius : stepX * DEFAULT_RADIUS_CELLS
    const sources = getSources(data.values, { columns, rows, stepX, stepY }, extent)
    const diffusion = { sources, sigmaX: radius / stepX, sigmaY: radius / stepY }
    const values = diffuse(diffusion, 1, { columns, rows })

    const max = values.reduce((highest, value) => Math.max(highest, value), 0)
    const viewport = data.image ? createViewport(data, extent, { columns, rows }, max) : undefined

    return { columns, rows, values, min: 0, max, extent, diffusion, viewport }
}

function createViewport(
    data: HeatMapData,
    extent: Extent,
    grid: Pick<Grid, 'columns' | 'rows'>,
    baseMax: number,
): FieldViewport {
    const { columns: baseColumns, rows: baseRows } = grid
    const points = data.values.map(point => ({ x: Number(point.x), y: Number(point.y), value: point.value })),
        baseCellArea = extent.width / baseColumns * extent.height / baseRows

    return {
        extent,
        create(bounds, columns, rows): ViewportField {
            const localExtent = { width: bounds.width, height: bounds.height },
                stepX = localExtent.width / columns,
                stepY = localExtent.height / rows,
                radius = data.radius && data.radius > 0 ? data.radius : stepX * DEFAULT_RADIUS_CELLS,
                localPoints = points
                    .filter(({ x, y }) => x >= bounds.x
                                          && x <= bounds.x + bounds.width
                                          && y >= bounds.y
                                          && y <= bounds.y + bounds.height)
                    .map(({ x, y, value }) => ({ x: x - bounds.x, y: y - bounds.y, value })),
                sources = getSources(localPoints, { columns, rows, stepX, stepY }, localExtent),
                diffusion = { sources, sigmaX: radius / stepX, sigmaY: radius / stepY },
                scale = baseCellArea / (stepX * stepY),
                values = diffuse(diffusion, 1, { columns, rows })

            if (scale !== 1) {
                for (let index = 0; index < values.length; index++) {
                    values[index] *= scale
                }
            }

            return { bounds, columns, rows, values, min: 0, max: baseMax || 1, diffusion }
        },
    }
}

interface GridSteps {
    columns: number
    rows: number
    stepX: number
    stepY: number
}

function getSources(points: Pick<HeatMapCell, 'x' | 'y' | 'value'>[], { columns, rows, stepX, stepY }: GridSteps, extent: Extent) {
    const sources = new Float32Array(columns * rows)

    for (const point of points) {
        const x = Number(point.x)
        const y = Number(point.y)

        if (!isInside(x, y, extent)) {
            continue
        }

        const fx = x / stepX - .5
        const fy = y / stepY - .5
        const column = Math.floor(fx)
        const row = Math.floor(fy)

        const tx = fx - column
        const ty = fy - row

        for (const [dx, dy, weight] of [
            [0, 0, (1 - tx) * (1 - ty)],
            [1, 0, tx * (1 - ty)],
            [0, 1, (1 - tx) * ty],
            [1, 1, tx * ty],
        ]) {
            const index = clamp(row + dy, 0, rows - 1) * columns + clamp(column + dx, 0, columns - 1)

            sources[index] += (point.value ?? 0) * weight
        }
    }

    return sources
}