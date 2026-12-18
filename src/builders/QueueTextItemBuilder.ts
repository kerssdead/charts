import QueueItemBaseBuilder from '@/builders/QueueItemBaseBuilder'
import { stringWidth } from '@/helpers/Text'
import type TextContext from '@/helpers/TextContext'
import type { TextAlignment, TextBaseline } from '@/static/Enums'
import { SYSTEM_FONT_FAMILY } from '@/static/Typography'
import type RenderItem from '@/types/RenderItem'
import type RenderItemArc from '@/types/RenderItemArc'
import type { Orbit } from '@/types/RenderItemText'
import RenderItemText from '@/types/RenderItemText'

export default class QueueTextItemBuilder extends QueueItemBaseBuilder<RenderItemText> {
    constructor(text: string, private readonly textContext?: TextContext) {
        super(new RenderItemText(text))
    }

    build(): RenderItem {
        if (this.shape.requiresTextWidth) {
            this.shape.setTextMetrics(
                this.textContext?.fontFamily ?? SYSTEM_FONT_FAMILY,
                stringWidth(this.shape.value, this.shape.fontSize, this.textContext) / 2,
            )
        } else {
            this.shape.fontFamily = this.textContext?.fontFamily ?? SYSTEM_FONT_FAMILY
        }

        return super.build()
    }

    position(x: number, y: number): this {
        return this.chain(() => this.shape.absolute = { x, y })
    }

    orbit(angle: number, orbit: Orbit): this {
        return this.chain(() => {
            this.shape.angle = angle
            this.shape.orbit = orbit
        })
    }

    follow(arc: RenderItemArc): this {
        return this.chain(() => this.shape.follow = arc)
    }

    size(value: number): this {
        return this.chain(() => this.shape.fontSize = value)
    }

    align(value: TextAlignment): this {
        return this.chain(() => this.shape.alignment = value)
    }

    baseline(value: TextBaseline): this {
        return this.chain(() => this.shape.baseline = value)
    }

    rotate(angle: number): this {
        return this.chain(() => this.shape.rotate = angle)
    }

    clip(width: number): this {
        return this.chain(() => this.shape.clipWidth = width)
    }
}