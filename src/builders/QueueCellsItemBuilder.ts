import QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import type CellsRenderData from '@/types/CellsRenderData'
import type ItemData from '@/types/ItemData'
import type { CellLookup } from '@/types/RenderItemCells'
import RenderItemCells from '@/types/RenderItemCells'

export default class QueueCellsItemBuilder extends QueueItemBaseBuilder<RenderItemCells> {
    constructor() {
        super(new RenderItemCells())
    }

    box(x: number, y: number, width: number, height: number): this {
        return this.chain(() => this.shape.box = { x, y, width, height })
    }

    cells(cells: CellsRenderData): this {
        return this.chain(() => this.shape.cells = cells)
    }

    lookup(lookup: CellLookup<string>): this {
        return this.chain(() => this.shape.lookup = lookup)
    }

    dataLookup(lookup: CellLookup<ItemData>): this {
        return this.chain(() => this.shape.dataLookup = lookup)
    }
}