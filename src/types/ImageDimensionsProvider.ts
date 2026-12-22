import type { ImageCrossOriginInput } from '@/static/Enums'

export interface ImageDimensions {
    width: number
    height: number
}

export default interface ImageDimensionsProvider {
    readonly isActive: boolean
    getImageDimensions(url: string, crossOrigin?: ImageCrossOriginInput): ImageDimensions | null
    onImageSettled(listener: () => void): () => void
    onDispose(listener: () => void): () => void
}