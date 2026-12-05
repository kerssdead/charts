import ChartSettings from '@/types/ChartSettings'
import Size from '@/types/Size'

export interface ChartHost {
    readonly canvas: HTMLCanvasElement
    readonly size: Size
    readonly isAttached: boolean
    destroy(): void
}

export default class HeadlessHost implements ChartHost {
    readonly isAttached = true

    size: Size = { width: 0, height: 0 }

    ratio = 1

    constructor(readonly canvas: HTMLCanvasElement, settings: ChartSettings) {
        this.update(settings)
    }

    update(settings: ChartSettings) {
        this.ratio = settings.pixelRatio ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1)

        const width = parseDimension(settings.width) ?? this.canvas.width / this.ratio
        const height = parseDimension(settings.height) ?? this.canvas.height / this.ratio

        this.size = { width, height }

        if (settings.width !== undefined || settings.height !== undefined) {
            this.canvas.width = Math.round(width * this.ratio)
            this.canvas.height = Math.round(height * this.ratio)
        }
    }

    destroy() {
    }
}

function parseDimension(value: string | number | undefined) {
    if (value === undefined)
        return undefined

    const parsed = typeof value === 'number' ? value : Number.parseFloat(value)

    return Number.isFinite(parsed) ? parsed : undefined
}