import { getContext } from '@/helpers/Canvas'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import { scalePackedAlpha } from '@/helpers/PackedColor'
import Rectangle from '@/helpers/Rectangle'
import type { LabelsFrame } from '@/render/canvas/CanvasCellLabels'
import CanvasCellLabels from '@/render/canvas/CanvasCellLabels'
import type CellsRenderData from '@/types/CellsRenderData'
import type RenderItem from '@/types/RenderItem'
import type RenderItemCells from '@/types/RenderItemCells'

export default class CanvasCellsPainter {
    private readonly labels: CanvasCellLabels

    private readonly origin = Rectangle.empty()

    private layer: HTMLCanvasElement | null = null

    private image: ImageData | null = null

    private paintedInit = Number.NaN

    private paintedMorph = Number.NaN

    private paintedHover = -1

    private labelShape: RenderItemCells | null = null

    private labelInit = 1

    private readonly getLabelAlpha = (index: number) => {
        return this.labelShape?.getReveal(index, this.labelInit) ?? 0
    }

    private readonly labelsFrame: LabelsFrame = {
        box: this.origin,
        getAlpha: this.getLabelAlpha,
        isChanging: false,
    }

    constructor(private readonly createCanvas: CanvasFactory = getCanvasFactory()) {
        this.labels = new CanvasCellLabels(createCanvas)
    }

    render(ctx: CanvasRenderingContext2D, shape: RenderItemCells, item: RenderItem): void {
        const { cells, renderBox } = shape
        const { x, y, width, height } = renderBox

        if (!cells || width < 1 || height < 1) {
            return
        }

        const { init } = item.animation

        ctx.imageSmoothingEnabled = false
        ctx.drawImage(this.paint(shape, cells, init), x, y, width, height)
        ctx.imageSmoothingEnabled = true

        this.labelShape = shape
        this.labelInit = init
        this.labelsFrame.box = renderBox
        this.labelsFrame.isChanging = init < 1 || shape.morphProgress < 1
        this.labels.render(ctx, cells, this.labelsFrame)
    }

    release(): void {
        this.labels.release()

        if (this.layer) {
            this.layer.width = 0
            this.layer.height = 0
            this.layer = null
            this.image = null
        }

        this.labelShape = null
    }

    private paint(shape: RenderItemCells, cells: CellsRenderData, init: number): HTMLCanvasElement {
        const canvas = this.layer ??= this.createCanvas(0, 0)
        const { columns, rows } = cells

        if (canvas.width !== columns || canvas.height !== rows) {
            canvas.width = columns
            canvas.height = rows
            this.image = getContext(canvas).createImageData(columns, rows)
            this.paintedInit = Number.NaN
        }

        const isPainted = init === this.paintedInit
                          && shape.morphProgress === this.paintedMorph
                          && shape.hoverVersion === this.paintedHover

        if (isPainted || !this.image) {
            return canvas
        }

        this.paintedInit = init
        this.paintedMorph = shape.morphProgress
        this.paintedHover = shape.hoverVersion

        const pixels = new Uint32Array(this.image.data.buffer)

        for (let index = 0; index < pixels.length; index++) {
            pixels[index] = scalePackedAlpha(
                shape.getColor(index, shape.morphProgress),
                shape.getReveal(index, init) * shape.hoverAlpha(index),
            )
        }

        getContext(canvas).putImageData(this.image, 0, 0)

        return canvas
    }
}