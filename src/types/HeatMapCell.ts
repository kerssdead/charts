import Value from '@/types/base/Value'
import type ItemData from '@/types/ItemData'

interface HeatMapCellFields {
    id?: string
    color?: string
    label?: string
    disabled?: boolean
    data?: ItemData
    value?: number
    x?: string | number
    y?: string | number
}

export default class HeatMapCell extends Value {
    x: string | number | undefined

    y: string | number | undefined

    constructor(fields: HeatMapCellFields = {}) {
        super()

        this.id = fields.id ?? ''
        this.color = fields.color ?? ''
        this.label = fields.label
        this.disabled = fields.disabled
        this.data = fields.data
        this.value = fields.value ?? null
        this.x = fields.x
        this.y = fields.y
    }
}