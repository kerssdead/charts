import QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import type { ImageCrossOriginInput } from '@/static/Enums'
import RenderItemImage from '@/types/RenderItemImage'

export default class QueueImageItemBuilder extends QueueItemBaseBuilder<RenderItemImage> {
    constructor(url: string) {
        super(new RenderItemImage(url))
    }

    position(x: number, y: number): this {
        return this.chain(() => this.shape.absolute = { x, y })
    }

    size(value: number): this {
        return this.chain(() => this.shape.size = value)
    }

    box(x: number, y: number, width: number, height: number): this {
        return this.chain(() => this.shape.box = { x, y, width, height })
    }

    crossOrigin(mode: ImageCrossOriginInput | undefined): this {
        return this.chain(() => this.shape.crossOrigin = mode)
    }
}