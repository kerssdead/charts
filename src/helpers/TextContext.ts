import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { createDefaultCanvas, getContext } from '@/helpers/CanvasFactory'
import type { TextOverrides, TextResources } from '@/static/TextResources'
import { createTextResources } from '@/static/TextResources'
import { normalizeFontFamily } from '@/static/Typography'

const MEASURE_FONT_SIZE = 100

const MEASURE_CACHE_LIMIT = 10000

const SCRATCH_SIZE = 1

export interface TextMeasurer {
    measure(text: string, fontSize: number, fontFamily: string): number
    clear?(): void
}

export class CanvasTextMeasurer implements TextMeasurer {
    private context: CanvasRenderingContext2D | null = null

    private readonly widths = new Map<string, number>()

    constructor(private readonly createCanvas: CanvasFactory = createDefaultCanvas) {
    }

    measure(text: string, fontSize: number, fontFamily: string): number {
        const key = `${ fontFamily }\u0000${ text }`
        const cachedWidth = this.widths.get(key)

        if (cachedWidth !== undefined) {
            return cachedWidth * fontSize
        }

        this.clearOldestWidths()

        const context = this.getContext(fontFamily)
        const width = context.measureText(text).width / MEASURE_FONT_SIZE

        this.widths.set(key, width)

        return width * fontSize
    }

    clear(): void {
        this.widths.clear()
    }

    private getContext(fontFamily: string): CanvasRenderingContext2D {
        this.context ??= getContext(this.createCanvas(SCRATCH_SIZE, SCRATCH_SIZE))

        const font = `${ String(MEASURE_FONT_SIZE) }px ${ fontFamily }`

        if (this.context.font !== font) {
            this.context.font = font
        }

        return this.context
    }

    private clearOldestWidths(): void {
        if (this.widths.size < MEASURE_CACHE_LIMIT) {
            return
        }

        let remaining = MEASURE_CACHE_LIMIT / 2

        for (const key of this.widths.keys()) {
            this.widths.delete(key)

            if (--remaining === 0) {
                return
            }
        }
    }
}

export default class TextContext {
    private measurementVersion = 0

    readonly fontFamily: string

    readonly resources: TextResources

    constructor(
        readonly locale: string | undefined,
        strings: TextOverrides | undefined,
        fontFamily: string | undefined,
        private readonly measurer: TextMeasurer = new CanvasTextMeasurer(),
    ) {
        this.fontFamily = normalizeFontFamily(fontFamily)
        this.resources = createTextResources(locale, strings)
    }

    stringWidth(text?: string, fontSize = 14): number {
        return text ? this.measurer.measure(text, fontSize, this.fontFamily) : 0
    }

    clearMeasurements(): void {
        this.measurer.clear?.()
        this.measurementVersion++
    }

    get measurementsVersion(): number {
        return this.measurementVersion
    }
}