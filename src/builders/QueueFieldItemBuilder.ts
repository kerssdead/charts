import QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import type FieldRenderData from '@/types/FieldRenderData'
import type { FieldLookup } from '@/types/RenderItemField'
import RenderItemField from '@/types/RenderItemField'

export default class QueueFieldItemBuilder extends QueueItemBaseBuilder<RenderItemField> {
    constructor() {
        super(new RenderItemField())
    }

    box(x: number, y: number, width: number, height: number): this {
        return this.chain(() => this.shape.box = { x, y, width, height })
    }

    field(field: FieldRenderData): this {
        return this.chain(() => this.shape.field = field)
    }

    lookup(lookup: FieldLookup): this {
        return this.chain(() => this.shape.lookup = lookup)
    }
}