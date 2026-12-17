import type { QueueAction } from '@/builders/QueueItemsBuilder'
import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { sampleField } from '@/helpers/FieldSampling'
import { clamp } from '@/helpers/Geometry'
import type Units from '@/helpers/Units'
import { REVEAL_DURATION } from '@/render/heatMap/HeatMapConstants'
import type { Field } from '@/render/heatMap/HeatMapField'
import { roundCoordinate } from '@/render/heatMap/HeatMapGrid'
import { toUnits } from '@/render/heatMap/HeatMapLayout'
import type RectangleDimensions from '@/types/RectangleDimensions'

export interface FieldItemContext {
    units: Units
    lut: Uint32Array
    isAlive: boolean | undefined
    formatValue: (value: number) => string
    tooltip: (...rows: (string | undefined)[]) => string
}

export default class HeatMapFieldItem {
    constructor(private readonly context: FieldItemContext) {
    }

    getAction(field: Field, area: RectangleDimensions): QueueAction {
        const { units, lut, isAlive } = this.context
        const box = toUnits(units, area)

        return (items: QueueItemsBuilder) => {
            items.field()
                .box(box.x, box.y, box.width, box.height)
                .field({ ...field, lut, alive: isAlive })
                .lookup((u, v) => this.describe(field, u, v))
                .init(REVEAL_DURATION, 0, true)
                .appearDuration(REVEAL_DURATION)
                .interact()
                .contextMenu()
                .key('heat-field')
        }
    }

    private describe(field: Field, u: number, v: number): string | null {
        if (field.cells) {
            return this.describeCell(field, u, v)
        }

        return this.describePoints(field, u, v)
    }

    private describeCell(field: Field, u: number, v: number): string | null {
        const { formatValue, tooltip } = this.context
        const column = clamp(Math.floor(u * field.columns), 0, field.columns - 1)
        const row = clamp(Math.floor(v * field.rows), 0, field.rows - 1)
        const cell = field.cells?.[row * field.columns + column]

        return cell ? tooltip(cell.label, formatValue(cell.value)) : null
    }

    private describePoints(field: Field, u: number, v: number): string | null {
        const visibleField = field.viewport?.current ?? field
        const position = getPointPosition(field, u, v)

        return this.context.tooltip(
            position,
            this.context.formatValue(sampleField(visibleField, u, v)),
        )
    }
}

function getPointPosition(field: Field, u: number, v: number): string | undefined {
    const { extent } = field

    if (!extent) {
        return undefined
    }

    const bounds = field.viewport?.current?.bounds
    const x = getFieldCoordinate(bounds?.x, bounds?.width, extent.width, u)
    const y = getFieldCoordinate(bounds?.y, bounds?.height, extent.height, v)

    return `x ${ String(x) }, y ${ String(y) }`
}

function getFieldCoordinate(origin: number | undefined, size: number | undefined, extent: number, ratio: number) {
    return roundCoordinate((origin ?? 0) + ratio * (size ?? extent))
}