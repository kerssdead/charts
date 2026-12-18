import type { ImageCrossOrigin } from '@/static/Enums'

export interface ImageDimensions {
    width: number
    height: number
}

export default interface ImageDimensionsProvider {
    readonly isActive: boolean
    getImageDimensions(url: string, crossOrigin?: ImageCrossOrigin): ImageDimensions | null
    onImageSettled(listener: () => void): () => void
    onDispose(listener: () => void): () => void
}