import type { LineDrawMode, PlotType } from '@/static/Enums'
import Value from '@/types/base/Value'
import type PlotPoint from '@/types/PlotPoint'

export default class PlotSeries extends Value {
    label!: string

    values!: PlotPoint[]

    type!: PlotType

    width?: number

    dash?: number[]

    drawMode?: LineDrawMode

    canToggle(): boolean {
        return true
    }
}