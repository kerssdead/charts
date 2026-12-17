import { FULL_ANGLE } from '@/static/constants/Index'
import HoverMap from '@/types/HoverMap'
import type Point from '@/types/Point'

const MARKER_RADIUS = 4

export default class LineMarkers {
    private readonly hovers = new HoverMap<number>()

    private hovered = -1

    get isVisible(): boolean {
        for (const [, hover] of this.hovers.entries()) {
            if (hover.value > 0) {
                return true
            }
        }

        return false
    }

    render(ctx: CanvasRenderingContext2D, stops: Point[], lineWidth: number): void {
        for (const index of this.hovers.keys()) {
            const marker = stops[index]
            const radius = (lineWidth / 2 + MARKER_RADIUS) * this.hovers.value(index)

            if (index < 0 || index >= stops.length || radius <= 0) {
                continue
            }

            ctx.beginPath()
            ctx.arc(marker.x, marker.y, radius, 0, FULL_ANGLE)
            ctx.fill()
        }
    }

    animate(hoveredIndex: number, now: DOMHighResTimeStamp, isInstant = false): boolean {
        const isTargetChanged = hoveredIndex !== this.hovered
        const targets = new Map<number, boolean>()

        this.hovered = hoveredIndex

        for (const [index, hover] of this.hovers.entries()) {
            if (!hover.isIdle) {
                targets.set(index, false)
            }
        }

        if (hoveredIndex >= 0) {
            targets.set(hoveredIndex, true)
        }

        this.hovers.update([...targets], now, isInstant)

        return isTargetChanged || this.hovers.isAnimating
    }
}