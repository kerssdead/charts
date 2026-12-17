import Rectangle from '@/helpers/Rectangle'
import { DEFAULT_LINE_WIDTH } from '@/static/constants/Index'
import { LineJoin } from '@/static/Enums'
import type CanvasWindow from '@/types/CanvasWindow'
import type RenderItemBase from '@/types/interfaces/RenderItemBase'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type RenderItem from '@/types/RenderItem'

const SOLID_LINE: number[] = []

const screenArea = Rectangle.empty()

interface DrawItemState {
    fill: string | undefined
    stroke: string | undefined
    shape: RenderItemBase
    item: RenderItem
}

export function clipItemTo(ctx: CanvasRenderingContext2D, clip: RectangleDimensions): void {
    ctx.save()
    ctx.beginPath()
    ctx.rect(clip.x, clip.y, clip.width, clip.height)
    ctx.clip()
}

export function getScreenArea(screen: CanvasWindow): RectangleDimensions {
    screenArea.width = screen.width
    screenArea.height = screen.height

    return screenArea
}

export function drawItem(ctx: CanvasRenderingContext2D, { fill, stroke, shape, item }: DrawItemState): void {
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

    shape.render(ctx, item)
}