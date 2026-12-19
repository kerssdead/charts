import { type ArcShape, getSectorCorner, getSectorTraceGeometry, type Ring, type SectorOutline } from '@/helpers/ArcSector'
import { ArcEdge } from '@/static/Enums'

export function traceSector(ctx: CanvasRenderingContext2D, shape: ArcShape, outline: SectorOutline): boolean {
    const angle = shape.end - shape.start

    if (angle <= 0) {
        return false
    }

    const geometry = getSectorTraceGeometry(angle, outline)
    const outerRing: Ring = { radius: outline.radius, cornerRadius: geometry.outerCorner, isOuter: true }
    const outerStart = getSectorCorner(shape, ArcEdge.Start, outerRing, geometry.halfGap)
    const outerEnd = getSectorCorner(shape, ArcEdge.End, outerRing, geometry.halfGap)

    traceCorner(ctx, outerStart, outerStart.edge, outerStart.circle)
    ctx.arc(shape.x, shape.y, outline.radius, outerStart.angle, outerEnd.angle)
    traceCorner(ctx, outerEnd, outerEnd.circle, outerEnd.edge)

    if (geometry.isApex) {
        ctx.lineTo(
            shape.x + geometry.inner * Math.cos(shape.middle),
            shape.y + geometry.inner * Math.sin(shape.middle),
        )
    } else {
        const innerRing: Ring = { radius: geometry.inner, cornerRadius: geometry.innerCorner, isOuter: false }
        const innerEnd = getSectorCorner(shape, ArcEdge.End, innerRing, geometry.halfGap)
        const innerStart = getSectorCorner(shape, ArcEdge.Start, innerRing, geometry.halfGap)

        traceCorner(ctx, innerEnd, innerEnd.edge, innerEnd.circle)
        ctx.arc(shape.x, shape.y, geometry.inner, innerEnd.angle, innerStart.angle, true)
        traceCorner(ctx, innerStart, innerStart.circle, innerStart.edge)
    }

    ctx.closePath()

    return true
}

function traceCorner(
    ctx: CanvasRenderingContext2D,
    corner: { x: number; y: number; radius: number },
    from: number,
    to: number,
): void {
    const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from))

    ctx.arc(corner.x, corner.y, corner.radius, from, from + turn, turn < 0)
}