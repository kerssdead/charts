import { lerp } from '@/helpers/Geometry'
import type { CurveSegment } from '@/helpers/MonotoneCurve'
import { getMonotoneSegments, splitCurveSegment } from '@/helpers/MonotoneCurve'
import { LineDrawMode } from '@/static/Enums'
import type Point from '@/types/Point'

function segmentLength(stops: Point[], index: number) {
    return Math.hypot(stops[index].x - stops[index - 1].x, stops[index].y - stops[index - 1].y)
}

export default class LinePathTracer {
    readonly partialStop: Point = { x: 0, y: 0 }

    private readonly isSmooth: boolean

    private curveSegments: CurveSegment[] = []

    private partialCurveSegment: CurveSegment | null = null

    private lengths: number[] = []

    private total = 0

    private lengthStops: Point[] | null = null

    private isMorphing = false

    constructor(drawMode: LineDrawMode = LineDrawMode.Straight) {
        this.isSmooth = drawMode === LineDrawMode.Smooth
    }

    get isSmoothCurve(): boolean {
        return this.isSmooth
    }

    updateCurve(stops: Point[], isMorphing = false): void {
        this.isMorphing = isMorphing

        if (this.isSmooth) {
            this.curveSegments = getMonotoneSegments(stops)
        }
    }

    placeProgress(stops: Point[], progress: number): number {
        const lengths = this.isMorphing || this.lengthStops !== stops
            ? this.cacheLengths(stops)
            : this.lengths

        let left = this.total * progress

        for (let i = 1; i < stops.length; i++) {
            const length = lengths[i]

            if (left >= length) {
                left -= length

                continue
            }

            this.placePartialStop(stops, i, length === 0 ? 0 : left / length)

            return i
        }

        return stops.length
    }

    private cacheLengths(stops: Point[]) {
        this.lengthStops = stops

        let total = 0

        this.lengths = stops.map((_, i) => {
            if (i === 0) {
                return 0
            }

            const length = segmentLength(stops, i)

            total += length

            return length
        })

        this.total = total

        return this.lengths
    }

    placePartialStop(stops: Point[], endIndex: number, segmentProgress: number): void {
        const from = stops[endIndex - 1]
        const to = stops[endIndex]

        if (this.isSmooth) {
            this.partialCurveSegment = splitCurveSegment(from, this.curveSegments[endIndex - 1], segmentProgress)
            this.partialStop.x = this.partialCurveSegment.end.x
            this.partialStop.y = this.partialCurveSegment.end.y

            return
        }

        this.partialStop.x = lerp(from.x, to.x, segmentProgress)
        this.partialStop.y = lerp(from.y, to.y, segmentProgress)
    }

    pointAt(stops: Point[], drawnStopCount: number, index: number): Point {
        return index < drawnStopCount ? stops[index] : this.partialStop
    }

    curveSegmentTo(index: number, drawnStopCount: number): CurveSegment | null {
        return index < drawnStopCount ? this.curveSegments[index - 1] ?? null : this.partialCurveSegment
    }
}