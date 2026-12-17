import { clamp, lerp } from '@/helpers/Geometry'
import type { ThemePalette } from '@/Theme'
import type CanvasWindow from '@/types/CanvasWindow'
import type LeaderOrigin from '@/types/interfaces/LeaderOrigin'
import type LeaderTarget from '@/types/interfaces/LeaderTarget'
import RenderItemBase from '@/types/interfaces/RenderItemBase'
import type Point from '@/types/Point'
import type RenderItem from '@/types/RenderItem'

interface LeaderAngles {
    offset: number
    anchor: number
}

type LeaderCanvas = LeaderAngles & {
    gap: number
    length: number
}

interface LeaderPath {
    opacity: number
    start: Point
    controlStart: Point
    controlEnd: Point
    end: Point
}

export default class RenderItemLeaderLine extends RenderItemBase {
    target: LeaderTarget | null = null

    targetItem: RenderItem | null = null

    gap = 0

    length = 0

    offset = 0

    anchor = 0

    from: LeaderAngles | null = null

    private window!: CanvasWindow

    private canvas: LeaderCanvas = { gap: 0, length: 0, offset: 0, anchor: 0 }

    constructor(readonly origin: LeaderOrigin, readonly originItem: RenderItem) {
        super()
    }

    defaultColor(theme: ThemePalette): string {
        return theme.line
    }

    current(morph = 1): LeaderAngles {
        if (!this.from || morph >= 1) {
            return { offset: this.offset, anchor: this.anchor }
        }

        return {
            offset: lerp(this.from.offset, this.offset, morph),
            anchor: lerp(this.from.anchor, this.anchor, morph),
        }
    }

    morphFrom(previous: RenderItemBase, morph: number): boolean {
        if (!(previous instanceof RenderItemLeaderLine)) {
            return false
        }

        this.from = previous.current(morph)

        return true
    }

    adjust(window: CanvasWindow, morph = 1): void {
        this.window = window

        this.canvas = {
            ...this.current(morph),
            gap: window.scaleX(this.gap),
            length: window.scaleX(this.length),
        }
    }

    getDependencies(): RenderItemBase[] {
        return this.targetItem ? [this.originItem.shape, this.targetItem.shape] : [this.originItem.shape]
    }

    render(ctx: CanvasRenderingContext2D): void {
        const path = this.getPath()

        if (!path) {
            return
        }

        ctx.globalAlpha *= path.opacity
        ctx.beginPath()
        ctx.moveTo(path.start.x, path.start.y)
        ctx.bezierCurveTo(
            path.controlStart.x,
            path.controlStart.y,
            path.controlEnd.x,
            path.controlEnd.y,
            path.end.x,
            path.end.y,
        )
        ctx.stroke()
    }

    private getPath(): LeaderPath | null {
        const target = this.target
        const targetItem = this.targetItem
        const visibility = targetItem?.animation.visibility ?? 0
        const originAnimation = this.originItem.animation

        if (!target || !targetItem || visibility <= 0
            || originAnimation.init <= 0 || originAnimation.visibility <= 0) {
            return null
        }

        const { x, y, angle, distance, lift } = this.origin.leaderOrigin()
        const anchorAngle = angle + this.canvas.anchor
        const turn = this.canvas.offset - this.canvas.anchor
        const targetAngle = anchorAngle + turn

        const start = distance + this.canvas.gap
        const end = start + this.canvas.length
        const liftedStart = start + lift
        const handle = 4 / 3 * Math.tan(turn / 4) * end

        const endX = x + end * Math.cos(targetAngle)
        const endY = y + end * Math.sin(targetAngle)

        const box = target.leaderBox(this.window, targetItem.animation.morph)

        return {
            opacity: this.originItem.animation.visibility * visibility,
            start: { x: x + liftedStart * Math.cos(anchorAngle), y: y + liftedStart * Math.sin(anchorAngle) },
            controlStart: {
                x: x + end * Math.cos(anchorAngle) - handle * Math.sin(anchorAngle),
                y: y + end * Math.sin(anchorAngle) + handle * Math.cos(anchorAngle),
            },
            controlEnd: {
                x: endX + handle * Math.sin(targetAngle),
                y: endY - handle * Math.cos(targetAngle),
            },
            end: {
                x: clamp(endX, box.x - box.halfWidth, box.x + box.halfWidth),
                y: clamp(endY, box.y - box.halfHeight, box.y + box.halfHeight),
            },
        }
    }
}