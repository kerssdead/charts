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

        const layer = this.paint(
            shape,
            clamp(Math.ceil(width / BITMAP_DOWNSCALE), 1, BITMAP_MAX_SIZE),
            clamp(Math.ceil(height / BITMAP_DOWNSCALE), 1, BITMAP_MAX_SIZE),
            field,
            item.animation.init,
        )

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
        width: number,
        height: number,
        source: FieldRenderData,
        reveal: number,
    ): HTMLCanvasElement {
        const canvas = this.layer ??= this.createCanvas(0, 0)

        if (canvas.width !== width || canvas.height !== height || source !== this.paintedSource) {
            canvas.width = width
            canvas.height = height
            shape.prepareRaster(width, height, source)
            this.image = getContext(canvas).createImageData(width, height)
            this.paintedReveal = Number.NaN
            this.paintedSource = source
        }

        const isPainted = reveal === this.paintedReveal
                          && shape.morphProgress === this.paintedMorph
                          && shape.lifeFrame === this.paintedFrame

        if (isPainted || !this.image) {
            return canvas
        }

        this.paintedReveal = reveal
        this.paintedMorph = shape.morphProgress
        this.paintedFrame = shape.lifeFrame

        const { levels, lut } = shape.getLevels(width, height, source, reveal)
        const pixels = new Uint32Array(this.image.data.buffer)

        for (let index = 0; index < pixels.length; index++) {
            pixels[index] = lut[levels[index]]
        }

        getContext(canvas).putImageData(this.image, 0, 0)

        return canvas
    }
}