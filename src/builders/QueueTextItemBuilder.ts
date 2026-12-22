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

    position(x: number, y: number) {
        this.shape.absolute = { x, y }

        return this
    }

    orbit(angle: number, orbit: Orbit) {
        this.shape.angle = angle
        this.shape.orbit = orbit

        return this
    }

    follow(arc: RenderItemArc) {
        this.shape.follow = arc

        return this
    }

    size(value: number) {
        this.shape.fontSize = value

        return this
    }

    align(value: TextAlignment) {
        this.shape.alignment = value

        return this
    }

    baseline(value: TextBaseline) {
        this.shape.baseline = value

        return this
    }

    rotate(angle: number) {
        this.shape.rotate = angle

        return this
    }

    clip(width: number) {
        this.shape.clipWidth = width

        return this
    }
}