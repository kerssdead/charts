import { Diffusion } from '@/helpers/FieldBlur'
import RectangleDimensions from '@/types/RectangleDimensions'

export type ViewportField = {
    bounds: RectangleDimensions
    columns: number
    rows: number
    values: Float32Array
    min: number
    max: number
    diffusion?: Diffusion
}

export type FieldViewport = {
    extent: { width: number; height: number }
    current?: ViewportField
    create: (bounds: RectangleDimensions, columns: number, rows: number) => ViewportField
}

export default interface FieldRenderData {
    columns: number
    rows: number
    values: Float32Array
    min: number
    max: number
    lut: Uint32Array
    diffusion?: Diffusion
    alive?: boolean
    viewport?: FieldViewport
}