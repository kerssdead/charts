import { getContext } from '@/helpers/Canvas'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import { clamp } from '@/helpers/Geometry'
import type FieldRenderData from '@/types/FieldRenderData'
import type RenderItem from '@/types/RenderItem'
import type RenderItemField from '@/types/RenderItemField'

const BITMAP_DOWNSCALE = 2

const BITMAP_MAX_SIZE = 1024

export default class CanvasFieldPainter {
    private layer: HTMLCanvasElement | null = null

    private image: ImageData | null = null

    private paintedReveal = Number.NaN

    private paintedMorph = Number.NaN

    private paintedFrame = -1

    private paintedSource: FieldRenderData | null = null

    constructor(private readonly createCanvas: CanvasFactory = getCanvasFactory()) {
    }

    render(ctx: CanvasRenderingContext2D, shape: RenderItemField, item: RenderItem): void {
        const { x, y, width, height } = shape.renderBox
        const field = shape.renderField

        if (!field || width < 1 || height < 1) {
            return
        }

        const layer = this.paint(shape, field, item.animation.init)

        ctx.imageSmoothingEnabled = true
        ctx.drawImage(layer, x, y, width, height)
    }

    release(): void {
        if (this.layer) {
            this.layer.width = 0
            this.layer.height = 0
            this.layer = null
            this.image = null
        }

        this.paintedSource = null
    }

    private paint(
        shape: RenderItemField,
        source: FieldRenderData,
        reveal: number,
    ): HTMLCanvasElement {
        const { width, height } = shape.renderBox
        const columns = clamp(Math.ceil(width / BITMAP_DOWNSCALE), 1, BITMAP_MAX_SIZE)
        const rows = clamp(Math.ceil(height / BITMAP_DOWNSCALE), 1, BITMAP_MAX_SIZE)
        const canvas = this.prepareLayer(shape, source, columns, rows)
        const image = this.image

        const isPainted = reveal === this.paintedReveal
                          && shape.morphProgress === this.paintedMorph
                          && shape.lifeFrame === this.paintedFrame

        if (isPainted || !image) {
            return canvas
        }

        this.paintPixels(shape, source, reveal, { columns, rows, canvas, image })

        return canvas
    }

    private prepareLayer(
        shape: RenderItemField,
        source: FieldRenderData,
        columns: number,
        rows: number,
    ): HTMLCanvasElement {
        const canvas = this.layer ??= this.createCanvas(0, 0)

        if (canvas.width !== columns || canvas.height !== rows || source !== this.paintedSource) {
            canvas.width = columns
            canvas.height = rows
            shape.prepareRaster(columns, rows, source)
            this.image = getContext(canvas).createImageData(columns, rows)
            this.paintedReveal = Number.NaN
            this.paintedSource = source
        }

        return canvas
    }

    private paintPixels(
        shape: RenderItemField,
        source: FieldRenderData,
        reveal: number,
        { columns, rows, canvas, image }: {
            columns: number
            rows: number
            canvas: HTMLCanvasElement
            image: ImageData
        },
    ): void {
        this.paintedReveal = reveal
        this.paintedMorph = shape.morphProgress
        this.paintedFrame = shape.lifeFrame

        const { levels, lut } = shape.getLevels(columns, rows, source, reveal)
        const pixels = new Uint32Array(image.data.buffer)

        for (let index = 0; index < pixels.length; index++) {
            pixels[index] = lut[levels[index]]
        }

        getContext(canvas).putImageData(image, 0, 0)
    }
}