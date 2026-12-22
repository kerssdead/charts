import { sampleField } from '@/helpers/FieldSampling'
import { lerp } from '@/helpers/Geometry'
import type FieldRenderData from '@/types/FieldRenderData'

interface Snapshot {
    values: Float32Array
    min: number
    max: number
}

export default class FieldMorph {
    private from: Snapshot | null = null

    get hasSource(): boolean {
        return this.from !== null
    }

    capture(previous: FieldMorph, previousField: FieldRenderData, progress: number, next: FieldRenderData): void {
        const { columns, rows } = next
        const values = new Float32Array(columns * rows)

        const from = progress >= 1 ? null : previous.from
        const fromField = from ? { ...previousField, values: from.values } : null

        for (let row = 0; row < rows; row++) {
            const rowOffset = row * columns
            const v = (row + .5) / rows

            for (let column = 0; column < columns; column++) {
                const u = (column + .5) / columns
                const to = sampleField(previousField, u, v)

                values[rowOffset + column] = fromField
                                                 ? lerp(sampleField(fromField, u, v), to, progress)
                                                 : to
            }
        }

        this.from = {
            values,
            min: from ? lerp(from.min, previousField.min, progress) : previousField.min,
            max: from ? lerp(from.max, previousField.max, progress) : previousField.max,
        }
    }

    blend(field: FieldRenderData, progress: number): FieldRenderData {
        const from = this.from

        if (!from) {
            return field
        }

        return {
            ...field,
            values: field.values.map((value, index) => lerp(from.values[index], value, progress)),
            min: lerp(from.min, field.min, progress),
            max: lerp(from.max, field.max, progress),
        }
    }
}