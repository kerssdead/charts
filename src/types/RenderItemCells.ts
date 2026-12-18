import ease from '@/animation/Animations'
import CellsHover from '@/helpers/CellsHover'
import { clamp } from '@/helpers/Geometry'
import { blendPacked, getPackedAlpha } from '@/helpers/PackedColor'
import Rectangle from '@/helpers/Rectangle'
import { AnimationTiming } from '@/static/constants/Index'
import type CanvasWindow from '@/types/CanvasWindow'
import type CellsRenderData from '@/types/CellsRenderData'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import RenderItemBase from '@/types/interfaces/RenderItemBase'
import type ItemData from '@/types/ItemData'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'

export type CellLookup<T> = (index: number) => T | null

interface MorphSource {
    box: RectangleDimensions
    colors: Uint32Array
}

const CELL_SHARE = AnimationTiming.heatMapInit / (AnimationTiming.heatMapInit + AnimationTiming.heatMapRipple)

export default class RenderItemCells extends RenderItemBase {
    box: RectangleDimensions = Rectangle.empty()

    cells: CellsRenderData | null = null

    lookup: CellLookup<string> = () => null

    dataLookup: CellLookup<ItemData> = () => null

    private readonly canvasBox = Rectangle.empty()

    private readonly hover = new CellsHover()

    private from: MorphSource | null = null

    private morph = 1

    get renderBox(): RectangleDimensions {
        return this.canvasBox
    }

    get morphProgress(): number {
        return this.morph
    }

    get hoverVersion(): number {
        return this.hover.version
    }

    hoverAlpha(index: number): number {
        return this.hover.getAlpha(index)
    }

    adjust(window: CanvasWindow, morph = 1): void {
        this.morph = morph

        window.mapBox(this.currentBox(), this.canvasBox)
    }

    animateHover(point: Point | null, now: DOMHighResTimeStamp, isInstant = false): boolean {
        return this.hover.step(point && this.indexAt(point), now, isInstant)
    }

    morphFrom(previous: RenderItemBase, morph: number): boolean {
        if (!(previous instanceof RenderItemCells) || !previous.cells || !this.cells) {
            return false
        }

        const { columns, rows } = this.cells
        const colors = new Uint32Array(columns * rows)

        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const u = (column + .5) / columns
                const v = (row + .5) / rows

                colors[row * columns + column] = previous.colorAt(u, v, morph)
            }
        }

        this.from = { box: previous.currentBox(morph), colors }

        return true
    }

    getBounds(): Bounds {
        return Rectangle.toBounds(this.canvasBox)
    }

    isMouseOver(point: Point): boolean {
        return this.indexAt(point) !== null
    }

    tooltipAt(point: Point): string | null {
        const index = this.indexAt(point)

        return index === null ? null : this.lookup(index)
    }

    dataAt(point: Point): ItemData | null {
        const index = this.indexAt(point)

        return index === null ? null : this.dataLookup(index)
    }

    private indexAt(point: Point) {
        const { x, y, width, height } = this.canvasBox

        if (!this.cells || !Rectangle.contains(this.canvasBox, point)) {
            return null
        }

        const { columns, rows, colors } = this.cells
        const column = clamp(Math.floor((point.x - x) / width * columns), 0, columns - 1)
        const row = clamp(Math.floor((point.y - y) / height * rows), 0, rows - 1)
        const index = row * columns + column

        return getPackedAlpha(colors[index]) > 0 ? index : null
    }

    private currentBox(morph: number = this.morph) {
        return this.from && morph < 1 ? Rectangle.lerp(this.from.box, this.box, morph) : this.box
    }

    private getCells(): CellsRenderData {
        if (!this.cells) {
            throw new Error('Cell render data is not initialized')
        }

        return this.cells
    }

    private colorAt(u: number, v: number, morph: number) {
        const { columns, rows } = this.getCells()
        const column = clamp(Math.floor(u * columns), 0, columns - 1)
        const row = clamp(Math.floor(v * rows), 0, rows - 1)

        return this.getColor(row * columns + column, morph)
    }

    getColor(index: number, morph: number) {
        const color = this.getCells().colors[index]

        return this.from && morph < 1 ? blendPacked(this.from.colors[index], color, morph) : color
    }

    getReveal(index: number, init: number) {
        if (init >= 1) {
            return 1
        }

        const delay = this.getCells().delays[index] * (1 - CELL_SHARE)

        return ease(clamp((init - delay) / CELL_SHARE, 0, 1))
    }

}