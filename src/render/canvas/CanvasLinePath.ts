import type LineMarkers from '@/helpers/LineMarkers'
import type LinePathTracer from '@/helpers/LinePathTracer'
import { FULL_ANGLE } from '@/static/constants/Index'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'

const PIECE_SEGMENTS = 16

const OPAQUE_COLOR_PREFIX = '#'

const POINT_MIN_RADIUS = 2

export function clipToBox(ctx: CanvasRenderingContext2D, { x, y, width, height }: RectangleDimensions): void {
    ctx.rect(x, y, width, height)
    ctx.clip()
    ctx.beginPath()
}

export function traceLinePath(
    ctx: CanvasRenderingContext2D,
    tracer: LinePathTracer,
    stops: Point[],
    drawnStopCount: number,
    start: number,
    end: number,
): void {
    const first = tracer.pointAt(stops, drawnStopCount, start)

    ctx.moveTo(first.x, first.y)

    for (let index = start + 1; index <= end; index++) {
        if (tracer.isSmoothCurve) {
            const segment = tracer.curveSegmentTo(index, drawnStopCount)

            if (segment) {
                ctx.bezierCurveTo(
                    segment.firstControl.x,
                    segment.firstControl.y,
                    segment.secondControl.x,
                    segment.secondControl.y,
                    segment.end.x,
                    segment.end.y,
                )
            }
        } else {
            const point = tracer.pointAt(stops, drawnStopCount, index)

            ctx.lineTo(point.x, point.y)
        }
    }
}

export function strokeLinePath(
    ctx: CanvasRenderingContext2D,
    tracer: LinePathTracer,
    stops: Point[],
    drawnStopCount: number,
    lastPointIndex: number,
): void {
    if (lastPointIndex > PIECE_SEGMENTS
        && ctx.globalAlpha === 1
        && typeof ctx.strokeStyle === 'string'
        && ctx.strokeStyle.startsWith(OPAQUE_COLOR_PREFIX)) {
        for (let start = 0; start < lastPointIndex; start += PIECE_SEGMENTS) {
            ctx.beginPath()
            traceLinePath(
                ctx,
                tracer,
                stops,
                drawnStopCount,
                Math.max(start - 1, 0),
                Math.min(start + PIECE_SEGMENTS, lastPointIndex),
            )
            ctx.stroke()
        }

        return
    }

    traceLinePath(ctx, tracer, stops, drawnStopCount, 0, lastPointIndex)
    ctx.stroke()
}

export function renderSingleStop(
    ctx: CanvasRenderingContext2D,
    stops: Point[],
    drawnStopCount: number,
    hasPartialStop: boolean,
    width: number,
): boolean {
    if (drawnStopCount !== 1 || hasPartialStop) {
        return false
    }

    ctx.arc(stops[0].x, stops[0].y, Math.max(width, POINT_MIN_RADIUS), 0, FULL_ANGLE)
    ctx.fill()

    return true
}

export function renderLineMarkers(
    ctx: CanvasRenderingContext2D,
    markers: LineMarkers,
    stops: Point[],
    lineWidth: number,
): void {
    for (const index of markers.hoveredIndices) {
        const radius = markers.radius(index, lineWidth)

        if (index < 0 || index >= stops.length || radius <= 0) {
            continue
        }

        const marker = stops[index]

        ctx.beginPath()
        ctx.arc(marker.x, marker.y, radius, 0, FULL_ANGLE)
        ctx.fill()
    }
}