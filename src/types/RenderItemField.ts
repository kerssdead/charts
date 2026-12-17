import { createCanvas, getContext } from '@/helpers/Canvas'
import { diffuse } from '@/helpers/FieldBlur'
import FieldLife from '@/helpers/FieldLife'
import FieldMorph from '@/helpers/FieldMorph'
import FieldReveal from '@/helpers/FieldReveal'
import { sampleLevels } from '@/helpers/FieldSampling'
import { clamp } from '@/helpers/Geometry'
import Rectangle from '@/helpers/Rectangle'
import type CanvasWindow from '@/types/CanvasWindow'
import type { ViewportField } from '@/types/FieldRenderData'
import type FieldRenderData from '@/types/FieldRenderData'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import RenderItemBase from '@/types/interfaces/RenderItemBase'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type RenderItem from '@/types/RenderItem'

export type FieldLookup = (u: number, v: number) => string | null

const BITMAP_DOWNSCALE = 2

const BITMAP_MAX_SIZE = 1024

interface ViewportIntersection {
    left: number
    top: number
    right: number
    bottom: number
}

function getViewportIntersection(
    mapBox: RectangleDimensions,
    viewport: RectangleDimensions,
): ViewportIntersection {
    return {
        left: Math.max(mapBox.x, viewport.x),
        top: Math.max(mapBox.y, viewport.y),
        right: Math.min(mapBox.x + mapBox.width, viewport.x + viewport.width),
        bottom: Math.min(mapBox.y + mapBox.height, viewport.y + viewport.height),
    }
}

function isFullViewport(mapBox: RectangleDimensions, { left, top, right, bottom }: ViewportIntersection): boolean {
    return Math.abs(left - mapBox.x) < 1
           && Math.abs(top - mapBox.y) < 1
           && Math.abs(right - mapBox.x - mapBox.width) < 1
           && Math.abs(bottom - mapBox.y - mapBox.height) < 1
}

export default class RenderItemField extends RenderItemBase {
    box: RectangleDimensions = Rectangle.empty()

    field: FieldRenderData | null = null

    lookup: FieldLookup = () => null

    private readonly canvasBox = Rectangle.empty()

    private readonly mapBox = Rectangle.empty()

    private readonly life = new FieldLife()

    private readonly morphing = new FieldMorph()

    private readonly reveal = new FieldReveal()

    private layer: HTMLCanvasElement | null = null

    private image: ImageData | null = null

    private levels: Uint8Array = new Uint8Array(0)

    private morph = 1

    private paintedReveal = Number.NaN

    private paintedMorph = Number.NaN

    private paintedFrame = -1

    private paintedSource: FieldRenderData | null = null

    private visibleField: FieldRenderData | null = null

    private activeViewport: ViewportField | undefined

    adjust(window: CanvasWindow, morph = 1, viewport?: RectangleDimensions): void {
        this.morph = morph

        window.mapBox(this.box, this.mapBox)

        const field = this.field,
            fieldViewport = field?.viewport

        if (!field || !fieldViewport || !viewport || this.mapBox.width <= 0 || this.mapBox.height <= 0) {
            this.setVisibleField(field)
            this.copyBox(this.mapBox)

            return
        }
        this.adjustViewport(field, fieldViewport, viewport)
    }

    private adjustViewport(
        field: FieldRenderData,
        fieldViewport: NonNullable<FieldRenderData['viewport']>,
        viewport: RectangleDimensions,
    ): void {
        const intersection = getViewportIntersection(this.mapBox, viewport)
        const { left, top, right, bottom } = intersection

        if (right <= left || bottom <= top) {
            this.resetViewport(field, fieldViewport, Rectangle.empty())

            return
        }

        if (isFullViewport(this.mapBox, intersection)) {
            this.resetViewport(field, fieldViewport, this.mapBox)

            return
        }

        const bounds = {
                x: (left - this.mapBox.x) / this.mapBox.width * fieldViewport.extent.width,
                y: (top - this.mapBox.y) / this.mapBox.height * fieldViewport.extent.height,
                width: (right - left) / this.mapBox.width * fieldViewport.extent.width,
                height: (bottom - top) / this.mapBox.height * fieldViewport.extent.height,
            },
            columns = clamp(Math.ceil((right - left) / BITMAP_DOWNSCALE), 1, BITMAP_MAX_SIZE),
            rows = clamp(Math.ceil((bottom - top) / BITMAP_DOWNSCALE), 1, BITMAP_MAX_SIZE)

        if (this.shouldRefreshViewport(bounds, columns, rows, fieldViewport.current)) {
            fieldViewport.current = fieldViewport.create(bounds, columns, rows)
            this.setVisibleField(field, fieldViewport.current)
        }

        const current = fieldViewport.current

        if (!current) {
            this.resetViewport(field, fieldViewport, this.mapBox)

            return
        }

        this.canvasBox.x = this.mapBox.x + current.bounds.x / fieldViewport.extent.width * this.mapBox.width
        this.canvasBox.y = this.mapBox.y + current.bounds.y / fieldViewport.extent.height * this.mapBox.height
        this.canvasBox.width = current.bounds.width / fieldViewport.extent.width * this.mapBox.width
        this.canvasBox.height = current.bounds.height / fieldViewport.extent.height * this.mapBox.height
    }

    private resetViewport(
        field: FieldRenderData,
        fieldViewport: NonNullable<FieldRenderData['viewport']>,
        box: RectangleDimensions,
    ): void {
        fieldViewport.current = undefined
        this.setVisibleField(field)
        this.copyBox(box)
    }

    render(ctx: CanvasRenderingContext2D, item: RenderItem): void {
        const { x, y, width, height } = this.canvasBox
        const field = this.visibleField ?? this.field

        if (!field || width < 1 || height < 1) {
            return
        }

        const layer = this.paint(
            clamp(Math.ceil(width / BITMAP_DOWNSCALE), 1, BITMAP_MAX_SIZE),
            clamp(Math.ceil(height / BITMAP_DOWNSCALE), 1, BITMAP_MAX_SIZE),
            field,
            item.animation.init,
        )

        ctx.imageSmoothingEnabled = true
        ctx.drawImage(layer, x, y, width, height)
    }

    animateHover(point: Point | null, now: DOMHighResTimeStamp, isInstant = false): boolean {
        if (!this.field?.alive || !this.field.diffusion || isInstant) {
            this.life.stop()

            return false
        }

        const { x, y, width, height } = this.canvasBox

        this.life.tick(now, point && { u: (point.x - x) / width, v: (point.y - y) / height })

        return true
    }

    morphFrom(previous: RenderItemBase, morph: number): boolean {
        if (!(previous instanceof RenderItemField) || !previous.field || !this.field) {
            return false
        }

        this.morphing.capture(previous.morphing, previous.field, morph, this.field)

        return true
    }

    getBounds(): Bounds {
        return Rectangle.toBounds(this.canvasBox)
    }

    isMouseOver(point: Point): boolean {
        return Rectangle.contains(this.canvasBox, point)
    }

    tooltipAt(point: Point): string | null {
        const { x, y, width, height } = this.canvasBox

        return this.lookup((point.x - x) / width, (point.y - y) / height)
    }

    private paint(width: number, height: number, source: FieldRenderData, reveal: number) {
        const canvas = this.layer ??= createCanvas()

        if (canvas.width !== width || canvas.height !== height || source !== this.paintedSource) {
            this.resetLayer(canvas, width, height, source)
        }

        const isPainted = reveal === this.paintedReveal
                          && this.morph === this.paintedMorph
                          && this.life.frame === this.paintedFrame

        if (isPainted || !this.image) {
            return canvas
        }

        this.paintedReveal = reveal
        this.paintedMorph = this.morph
        this.paintedFrame = this.life.frame

        const { levels, lut } = this.getLevels(width, height, source, reveal)
        const pixels = new Uint32Array(this.image.data.buffer)

        for (let index = 0; index < pixels.length; index++) {
            pixels[index] = lut[levels[index]]
        }

        getContext(canvas).putImageData(this.image, 0, 0)

        return canvas
    }

    private resetLayer(canvas: HTMLCanvasElement, width: number, height: number, source: FieldRenderData): void {
        canvas.width = width
        canvas.height = height

        this.levels = sampleLevels(source, width, height, source.lut.length)
        this.reveal.measure(this.levels, source.lut.length)
        this.image = getContext(canvas).createImageData(width, height)
        this.paintedReveal = Number.NaN
        this.paintedSource = source
    }

    private getLevels(width: number, height: number, source: FieldRenderData, reveal: number) {
        const { diffusion, lut } = source
        const levelsOf = (field: FieldRenderData) => sampleLevels(field, width, height, lut.length)

        if (this.morphing.hasSource && this.morph < 1) {
            return { levels: levelsOf(this.morphing.blend(source, this.morph)), lut }
        }

        if (diffusion && this.life.isActive && reveal >= 1) {
            return { levels: levelsOf({ ...source, values: this.life.getValues(source, diffusion) }), lut }
        }

        if (!diffusion) {
            return { levels: this.levels, lut: this.reveal.getLut(lut, reveal) }
        }

        if (reveal >= 1) {
            return { levels: this.levels, lut }
        }

        return { levels: levelsOf({ ...source, values: diffuse(diffusion, reveal, source) }), lut }
    }

    private shouldRefreshViewport(
        bounds: RectangleDimensions,
        columns: number,
        rows: number,
        current: ViewportField | undefined,
    ) {
        if (!current) {
            return true
        }

        const xThreshold = Math.max(current.bounds.width / current.columns * 16, current.bounds.width * .04),
            yThreshold = Math.max(current.bounds.height / current.rows * 16, current.bounds.height * .04)

        return Math.abs(bounds.x - current.bounds.x) >= xThreshold
               || Math.abs(bounds.y - current.bounds.y) >= yThreshold
               || Math.abs(bounds.width - current.bounds.width) >= xThreshold
               || Math.abs(bounds.height - current.bounds.height) >= yThreshold
               || Math.abs(columns - current.columns) >= Math.max(2, current.columns * .1)
               || Math.abs(rows - current.rows) >= Math.max(2, current.rows * .1)
    }

    private setVisibleField(field: FieldRenderData | null, viewport?: ViewportField) {
        if (this.activeViewport === viewport && this.visibleField?.viewport === field?.viewport) {
            return
        }

        this.activeViewport = viewport
        this.visibleField = field && viewport ? { ...field, ...viewport } : field
    }

    private copyBox(box: RectangleDimensions) {
        this.canvasBox.x = box.x
        this.canvasBox.y = box.y
        this.canvasBox.width = box.width
        this.canvasBox.height = box.height
    }
}