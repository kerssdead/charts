import HoverMap from '@/types/HoverMap'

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

    get hoveredIndices(): IterableIterator<number> {
        return this.hovers.keys()
    }

    radius(index: number, lineWidth: number): number {
        return (lineWidth / 2 + MARKER_RADIUS) * this.hovers.value(index)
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