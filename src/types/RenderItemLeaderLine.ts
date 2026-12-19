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

    private readonly path: LeaderPath = {
        opacity: 0,
        start: { x: 0, y: 0 },
        controlStart: { x: 0, y: 0 },
        controlEnd: { x: 0, y: 0 },
        end: { x: 0, y: 0 },
    }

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

    getDrawPath(): LeaderPath | null {
        const target = this.target
        const targetItem = this.targetItem
        const visibility = targetItem?.animation.visibility ?? 0
        const originAnimation = this.originItem.animation

        if (!target || !targetItem || visibility <= 0
            || originAnimation.init <= 0 || originAnimation.visibility <= 0) {
            return null
        }

        const { x, y, angle, distance, lift } = this.origin.leaderOrigin(originAnimation.init)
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

        const path = this.path

        path.opacity = this.originItem.animation.visibility * visibility
        path.start.x = x + liftedStart * Math.cos(anchorAngle)
        path.start.y = y + liftedStart * Math.sin(anchorAngle)
        path.controlStart.x = x + end * Math.cos(anchorAngle) - handle * Math.sin(anchorAngle)
        path.controlStart.y = y + end * Math.sin(anchorAngle) + handle * Math.cos(anchorAngle)
        path.controlEnd.x = endX + handle * Math.sin(targetAngle)
        path.controlEnd.y = endY - handle * Math.cos(targetAngle)
        path.end.x = clamp(endX, box.x - box.halfWidth, box.x + box.halfWidth)
        path.end.y = clamp(endY, box.y - box.halfHeight, box.y + box.halfHeight)

        return path
    }
}