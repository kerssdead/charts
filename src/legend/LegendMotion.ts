import ease from '@/animation/Animations'
import { lerp } from '@/helpers/Geometry'
import Rectangle from '@/helpers/Rectangle'
import type { LegendEntry } from '@/legend/LegendLayout'
import { AnimationTiming } from '@/static/constants/Index'
import type Value from '@/types/base/Value'
import type Point from '@/types/Point'

export default class LegendMotion {
    leaving: LegendEntry[] = []

    private start: DOMHighResTimeStamp | null = null

    private isPending = false

    private from = new Map<string, Point>()

    private fromArea?: DOMRect

    constructor(private readonly getKey: (value: Value) => string) {
    }

    get isMoving(): boolean {
        return this.isPending || (this.start !== null)
    }

    get isStarted(): boolean {
        return (this.start !== null)
    }

    move(previous: LegendEntry[], previousArea: DOMRect | undefined, entries: LegendEntry[]): void {
        const keys = new Set(entries.map(entry => this.getKey(entry.value)))

        this.fromArea = previousArea
        this.from = new Map(previous.map(entry => [this.getKey(entry.value), { x: entry.x, y: entry.y }]))
        this.leaving = previous.filter(entry => !keys.has(this.getKey(entry.value)))
        this.start = null
        this.isPending = true
    }

    begin(now: DOMHighResTimeStamp): void {
        if (!this.isPending) {
            return
        }

        this.start = now
        this.isPending = false
    }

    finish(): void {
        this.start = null
        this.from.clear()
        this.fromArea = undefined
        this.leaving = []
    }

    getProgress(now: DOMHighResTimeStamp): number {
        if ((this.start === null)) {
            return 1
        }

        const progress = Math.min((now - this.start) / AnimationTiming.legend, 1)

        return progress === 1 ? 1 : ease(progress)
    }

    hasFrom(entry: LegendEntry): boolean {
        return this.from.has(this.getKey(entry.value))
    }

    getArea(area: DOMRect, progress: number): DOMRect {
        const from = this.fromArea

        if (!from) {
            return area
        }

        return Rectangle.rect(
            lerp(from.x, area.x, progress),
            lerp(from.y, area.y, progress),
            lerp(from.width, area.width, progress),
            lerp(from.height, area.height, progress),
        )
    }

    getCurrent(entry: LegendEntry, progress: number): LegendEntry {
        const from = this.from.get(this.getKey(entry.value))

        return from
            ? { ...entry, x: lerp(from.x, entry.x, progress), y: lerp(from.y, entry.y, progress) }
            : entry
    }
}