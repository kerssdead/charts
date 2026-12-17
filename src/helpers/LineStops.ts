import PointHelper from '@/helpers/PointHelper'
import Rectangle from '@/helpers/Rectangle'
import type CanvasWindow from '@/types/CanvasWindow'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'

export interface VisibleStops {
    start: number
    end: number
    width: number
}

export interface ClosestStopOptions {
    maxDistance: number
    isSortedX: boolean
    isClipped: boolean
    clip: RectangleDimensions
}

function getViewport(window: CanvasWindow) {
    const left = window.baseWidth > 0 ? 0 : window.x
    const width = window.baseWidth > 0 ? window.baseWidth : window.width

    return { left, right: left + width }
}

function getVisibleBounds(
    viewport: { left: number, right: number },
    isClipped: boolean,
    clip: RectangleDimensions,
) {
    return {
        left: Math.max(isClipped ? clip.x : viewport.left, viewport.left),
        right: Math.min(isClipped ? clip.x + clip.width : viewport.right, viewport.right),
    }
}

function findStop(stops: Point[], x: number, after: boolean): number {
    let low = 0
    let high = stops.length

    while (low < high) {
        const middle = Math.floor((low + high) / 2)
        const isBefore = after ? stops[middle].x <= x : stops[middle].x < x

        if (isBefore) {
            low = middle + 1
        } else {
            high = middle
        }
    }

    return low
}

export function getVisibleStops(
    stops: Point[],
    window: CanvasWindow,
    isClipped: boolean,
    clip: RectangleDimensions,
): VisibleStops {
    const bounds = getVisibleBounds(getViewport(window), isClipped, clip)
    const { left, right } = bounds

    if (right < left) {
        return { start: 0, end: 0, width: 0 }
    }

    const start = findStop(stops, left, false)
    const end = findStop(stops, right, true)

    return {
        start: Math.max(start - 1, 0),
        end: Math.min(end + 1, stops.length),
        width: Math.max(right - left, 1),
    }
}

export function reduceStops(stops: Point[], start: number, end: number): Point[] {
    const reduced: Point[] = []
    let bucketStart = start

    while (bucketStart < end) {
        const bucket = getStopBucket(stops, bucketStart, end)

        for (const index of bucket.indexes) {
            reduced.push(stops[index])
        }

        bucketStart = bucket.end
    }

    return reduced
}

function getStopBucket(stops: Point[], start: number, end: number): { end: number, indexes: number[] } {
    const x = Math.floor(stops[start].x)
    let bucketEnd = start + 1
    let minY = start
    let maxY = start

    while (bucketEnd < end && Math.floor(stops[bucketEnd].x) === x) {
        if (stops[bucketEnd].y < stops[minY].y) {
            minY = bucketEnd
        }

        if (stops[bucketEnd].y > stops[maxY].y) {
            maxY = bucketEnd
        }

        bucketEnd++
    }

    const indexes = [...new Set([start, minY, maxY, bucketEnd - 1])].sort((a, b) => a - b)

    return { end: bucketEnd, indexes }
}

export function findClosestStop(
    stops: Point[],
    point: Point,
    { maxDistance, isSortedX, isClipped, clip }: ClosestStopOptions,
): number {
    return PointHelper.findClosestStop(stops, point, maxDistance, {
        isSortedX,
        isInside: stop => !isClipped || Rectangle.contains(clip, stop),
    })
}