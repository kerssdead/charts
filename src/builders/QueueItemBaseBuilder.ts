import { FocusOrder } from '@/static/Enums'
import { ItemFlag as f } from '@/static/ItemFlag'
import type RenderItemBase from '@/types/interfaces/RenderItemBase'
import type ItemData from '@/types/ItemData'
import RenderItem from '@/types/RenderItem'
import type { Tooltip } from '@/types/Tooltip'

export default class QueueItemBaseBuilder<S extends RenderItemBase = RenderItemBase> {
    protected current: RenderItem

    constructor(readonly shape: S) {
        this.current = new RenderItem(shape)
    }

    build(): RenderItem {
        return this.current
    }

    interact() {
        this.current.set(f.Interactive)

        return this
    }

    init(duration: number, delay = 0, fade = false) {
        this.current.animation.init = 0
        this.current.animation.initDuration = duration
        this.current.animation.initDelay = delay
        this.current.animation.initFade = fade

        if (fade) {
            this.current.animation.visibility = 0
        }

        return this
    }

    appearDelay(delay: number) {
        this.current.animation.appearDelay = delay

        return this
    }

    appearDuration(duration: number) {
        this.current.animation.appearDuration = duration

        return this
    }

    hoverGroup(group: string) {
        this.current.hoverGroup = group

        return this
    }

    tooltip(template: Tooltip) {
        this.current.tooltipTemplate = template

        return this
    }

    data(data: ItemData | undefined) {
        this.current.data = data ?? null

        return this
    }

    color(color: string) {
        this.current.color = color

        return this
    }

    stroke(color: string) {
        this.current.stroke = color

        return this
    }

    layer(layer: number) {
        this.current.layer = layer

        return this
    }

    fixed(value = true) {
        this.current.set(f.Fixed, value)

        return this
    }

    key(value: string) {
        this.current.key = value

        return this
    }

    ghost(value = true) {
        this.current.setGhost(value)

        return this
    }

    axisValue(value: number) {
        this.current.axisValue = value

        return this
    }

    fade(value: boolean) {
        this.current.set(f.Fading, value)

        return this
    }

    monochrome() {
        this.current.set(f.Monochrome)

        return this
    }

    contextMenu() {
        this.current.set(f.ContextMenu)

        return this
    }

    focusable(order: FocusOrder = FocusOrder.Chart) {
        this.current.focusOrder = order

        return this
    }

    onClick(action: () => void) {
        this.current.onClick = action

        return this
    }
}