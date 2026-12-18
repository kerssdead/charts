import { getContext } from '@/helpers/Canvas'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import { TextAlignment, TextBaseline, TextDirection } from '@/static/Enums'
import { SYSTEM_FONT_FAMILY } from '@/static/Typography'
import type CellsRenderData from '@/types/CellsRenderData'
import type RectangleDimensions from '@/types/RectangleDimensions'

export type LabelAlpha = (index: number) => number

export interface LabelsFrame {
    box: RectangleDimensions
    getAlpha: LabelAlpha
    isChanging: boolean
}

const BASELINE_SHIFT = .3

export default class CellLabelsLayer {
    private layer: HTMLCanvasElement | null = null

    private readonly origin = { x: 0, y: 0 }

    private paintedKey: string | null = null

    constructor(private readonly createCanvas: CanvasFactory = getCanvasFactory()) {
    }

    render(
        ctx: CanvasRenderingContext2D,
        cells: CellsRenderData,
        { box, getAlpha, isChanging }: LabelsFrame,
    ): void {
        if (cells.labels.length === 0) {
            return
        }

        const ratio = ctx.getTransform().a
        const fontFamily = cells.fontFamily ?? SYSTEM_FONT_FAMILY
        const key = [box.x, box.y, box.width, box.height, ratio, fontFamily].map(String).join('|')

        if (isChanging || key !== this.paintedKey) {
            this.paint(cells, box, ratio, getAlpha, fontFamily)
        }

        this.paintedKey = isChanging ? null : key

        const layer = this.layer

        if (!layer) {
            return
        }

        ctx.drawImage(layer, this.origin.x, this.origin.y, layer.width / ratio, layer.height / ratio)
    }

    release(): void {
        if (this.layer) {
            this.layer.width = 0
            this.layer.height = 0
            this.layer = null
        }

        this.paintedKey = null
    }

    private paint(
        cells: CellsRenderData,
        box: RectangleDimensions,
        ratio: number,
        getAlpha: LabelAlpha,
        fontFamily: string,
    ) {
        const layer = this.layer ??= this.createCanvas(0, 0)
        const left = Math.floor(box.x * ratio)
        const top = Math.floor(box.y * ratio)

        layer.width = Math.max(Math.ceil((box.x + box.width) * ratio) - left, 1)
        layer.height = Math.max(Math.ceil((box.y + box.height) * ratio) - top, 1)

        this.origin.x = left / ratio
        this.origin.y = top / ratio

        const ctx = getContext(layer)

        ctx.setTransform(ratio, 0, 0, ratio, -left, -top)
        ctx.font = `${ String(cells.labelSize) }px ${ fontFamily }`
        ctx.direction = TextDirection.LeftToRight
        ctx.textAlign = TextAlignment.Center
        ctx.textBaseline = TextBaseline.Alphabetic

        const cellWidth = box.width / cells.columns
        const cellHeight = box.height / cells.rows
        const shift = cells.labelSize * BASELINE_SHIFT

        cells.labels.forEach((label, index) => {
            const alpha = label ? getAlpha(index) : 0

            if (!label || alpha <= 0) {
                return
            }

            ctx.globalAlpha = alpha
            ctx.fillStyle = label.color
            ctx.fillText(
                label.text,
                box.x + (index % cells.columns + .5) * cellWidth,
                box.y + (Math.floor(index / cells.columns) + .5) * cellHeight + shift,
            )
        })
    }
}