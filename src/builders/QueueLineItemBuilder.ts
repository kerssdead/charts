import QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import LinePathTracer from '@/helpers/LinePathTracer'
import type { LineDrawMode } from '@/static/Enums'
import type RectangleDimensions from '@/types/RectangleDimensions'
import RenderItemLine from '@/types/RenderItemLine'
import type { Tooltip } from '@/types/Tooltip'

export default class QueueLineItemBuilder extends QueueItemBaseBuilder<RenderItemLine> {
    constructor(createCanvas?: CanvasFactory) {
        super(new RenderItemLine(createCanvas))
    }

    stop(x: number, y: number, tooltip?: Tooltip): this {
        return this.chain(() => {
            this.shape.absolute.push({ x, y })

            if (tooltip !== undefined) {
                this.shape.tooltips.push(tooltip)
            }
        })
    }

    width(width: number): this {
        return this.chain(() => this.shape.width = width)
    }

    dash(segments: number[]): this {
        return this.chain(() => this.shape.dash = segments)
    }

    drawMode(mode?: LineDrawMode): this {
        return this.chain(() => this.shape.pathTracer = new LinePathTracer(mode))
    }

    area(baseline: number): this {
        return this.chain(() => this.shape.area.baseline = baseline)
    }

    clip(box: RectangleDimensions): this {
        return this.chain(() => this.shape.clip = box)
    }

    gradient(): this {
        return this.chain(() => this.shape.isGradient = true)
    }
}