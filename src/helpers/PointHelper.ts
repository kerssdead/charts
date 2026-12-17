import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type Size from '@/types/Size'

function getFirstStopAtOrAfter(stops: Point[], x: number): number {
    let low = 0
    let high = stops.length

    while (low < high) {
        const middle = (low + high) >> 1

        if (stops[middle].x < x) {
            low = middle + 1
        } else {
            high = middle
        }
    }

    return low
}

function scanClosestStop(
    stops: Point[],
    point: Point,
    { start, maxDistance, isSortedX, isInside }: {
        start: number
        maxDistance: number
        isSortedX: boolean
        isInside: (stop: Point) => boolean
    },
): number {
    let closest = -1
    let distance = maxDistance

    for (let index = start; index < stops.length; index++) {
        const stop = stops[index]

        if (isSortedX && stop.x > point.x + maxDistance) {
            break
        }

        if (!isInside(stop)) {
            continue
        }

        const current = Math.hypot(point.x - stop.x, point.y - stop.y)

        if (current <= distance) {
            closest = index
            distance = current
        }
    }

    return closest
}

const PointHelper = {
    same(a: Point | null | undefined, b: Point | null | undefined): boolean {
        return a?.x === b?.x && a?.y === b?.y
    },

    placeNear(point: Point, size: Size, offset: number, bounds: RectangleDimensions): Point {
        const { width, height } = size
        let x = point.x + offset
        let y = point.y + offset

        if (x + width > bounds.x + bounds.width) {
            x = point.x - offset - width
        }

        if (y + height > bounds.y + bounds.height) {
            y = point.y - offset - height
        }

        return { x: Math.max(x, bounds.x), y: Math.max(y, bounds.y) }
    },

    findClosestStop(
        stops: Point[],
        point: Point,
        maxDistance: number,
        { isSortedX, isInside }: { isSortedX: boolean; isInside: (stop: Point) => boolean },
    ): number {
        if (stops.length === 0) {
            return -1
        }

        const start = isSortedX ? getFirstStopAtOrAfter(stops, point.x - maxDistance) : 0

        return scanClosestStop(stops, point, { start, maxDistance, isSortedX, isInside })
    },
}

export default PointHelper