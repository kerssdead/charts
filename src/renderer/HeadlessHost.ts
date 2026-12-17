import type ChartSettings from '@/types/ChartSettings'
import type Size from '@/types/Size'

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

    update(settings: ChartSettings): void {
        this.ratio = settings.pixelRatio ?? (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1)

        const width = parseDimension(settings.width) ?? this.canvas.width / this.ratio
        const height = parseDimension(settings.height) ?? this.canvas.height / this.ratio

        this.size = { width, height }

        if (settings.width !== undefined || settings.height !== undefined) {
            this.canvas.width = Math.round(width * this.ratio)
            this.canvas.height = Math.round(height * this.ratio)
        }
    }

    destroy(): void {
        return undefined
    }
}

function parseDimension(value: string | number | undefined) {
    if (value === undefined) {
        return
    }

    const parsed = typeof value === 'number' ? value : Number.parseFloat(value)

    return Number.isFinite(parsed) ? parsed : undefined
}