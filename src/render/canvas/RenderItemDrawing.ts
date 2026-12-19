import { DEFAULT_LINE_WIDTH } from '@/static/constants/Index'
import { LineJoin } from '@/static/Enums'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type RenderItem from '@/types/RenderItem'

const SOLID_LINE: number[] = []

interface ItemStyle {
    fill: string | undefined
    stroke: string | undefined
}

export function clipItemTo(ctx: CanvasRenderingContext2D, clip: RectangleDimensions): void {
    ctx.save()
    ctx.beginPath()
    ctx.rect(clip.x, clip.y, clip.width, clip.height)
    ctx.clip()
}

export function drawItem(
    ctx: CanvasRenderingContext2D,
    item: RenderItem,
    { fill, stroke }: ItemStyle,
    drawShape: (ctx: CanvasRenderingContext2D, item: RenderItem) => void,
): void {
    ctx.beginPath()
    ctx.globalAlpha *= item.animation.visibility
    ctx.lineWidth = DEFAULT_LINE_WIDTH
    ctx.lineJoin = LineJoin.Miter
    ctx.setLineDash(SOLID_LINE)

    if (fill) {
        ctx.fillStyle = fill
    }

    if (stroke) {
        ctx.strokeStyle = stroke
    }

    drawShape(ctx, item)
}