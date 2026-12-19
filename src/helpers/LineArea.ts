import { lerp } from '@/helpers/Geometry'
import type CanvasWindow from '@/types/CanvasWindow'

export default class LineArea {
    baseline: number | null = null

    canvasBaseline = 0

    private fromBaseline: number | null = null

    current(morph = 1): number | null {
        if ((this.baseline === null) || (this.fromBaseline === null) || morph >= 1) {
            return this.baseline
        }

        return lerp(this.fromBaseline, this.baseline, morph)
    }

    morphFrom(previous: LineArea, morph: number): void {
        this.fromBaseline = previous.current(morph)
    }

    adjust(window: CanvasWindow, morph: number): void {
        const baseline = this.current(morph)

        if ((baseline !== null)) {
            this.canvasBaseline = window.mapY(baseline)
        }
    }
}