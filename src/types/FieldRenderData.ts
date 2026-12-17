import type { Diffusion } from '@/helpers/FieldBlur'
import type RectangleDimensions from '@/types/RectangleDimensions'

export interface ViewportField {
    bounds: RectangleDimensions
    columns: number
    rows: number
    values: Float32Array
    min: number
    max: number
    diffusion?: Diffusion
}

export interface FieldViewport {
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