import QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import type { ImageCrossOriginInput } from '@/static/Enums'
import RenderItemImage from '@/types/RenderItemImage'

export default class QueueImageItemBuilder extends QueueItemBaseBuilder<RenderItemImage> {
    constructor(url: string) {
        super(new RenderItemImage(url))
    }

    position(x: number, y: number) {
        this.shape.absolute = { x, y }

        return this
    }

    size(value: number) {
        this.shape.size = value

        return this
    }

    box(x: number, y: number, width: number, height: number) {
        this.shape.box = { x, y, width, height }

        return this
    }

    crossOrigin(mode: ImageCrossOriginInput | undefined) {
        this.shape.crossOrigin = mode

        return this
    }
}