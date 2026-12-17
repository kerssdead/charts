import { verticalGradient } from '@/helpers/Canvas'

export default class RectangleGradient {
    private lastColor: string | null = null

    private lastTop = Number.NaN

    private lastHeight = Number.NaN

    private stableGradient: CanvasGradient | null = null

    private isContextSaved = false

    apply(ctx: CanvasRenderingContext2D, color: string, top: number, height: number): void {
        if (this.isSameAsLast(color, top, height)) {
            this.stableGradient ??= verticalGradient(ctx, color, top, top + height)
            ctx.fillStyle = ctx.strokeStyle = this.stableGradient

            return
        }

        this.rememberLast(color, top, height)

        this.stableGradient = verticalGradient(ctx, color, top, top + height)
        ctx.fillStyle = ctx.strokeStyle = this.stableGradient
    }

    restore(ctx: CanvasRenderingContext2D): void {
        if (!this.isContextSaved) {
            return
        }

        ctx.restore()
        this.isContextSaved = false
    }

    private isSameAsLast(color: string, top: number, height: number) {
        return color === this.lastColor && top === this.lastTop && height === this.lastHeight
    }

    private rememberLast(color: string, top: number, height: number) {
        this.lastColor = color
        this.lastTop = top
        this.lastHeight = height
        this.stableGradient = null
    }
}