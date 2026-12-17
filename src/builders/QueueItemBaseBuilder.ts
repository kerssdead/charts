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

    protected chain(update: () => void): this {
        update()

        return this
    }

    interact(): this {
        return this.chain(() => {
            this.current.set(f.Interactive, true)
        })
    }

    init(duration: number, delay = 0, fade = false): this {
        return this.chain(() => {
            this.current.animation.init = 0
            this.current.animation.initDuration = duration
            this.current.animation.initDelay = delay
            this.current.animation.initFade = fade

            if (fade) {
                this.current.animation.visibility = 0
            }
        })
    }

    appearDelay(delay: number): this {
        return this.chain(() => this.current.animation.appearDelay = delay)
    }

    appearDuration(duration: number): this {
        return this.chain(() => this.current.animation.appearDuration = duration)
    }

    hoverGroup(group: string): this {
        return this.chain(() => this.current.hoverGroup = group)
    }

    tooltip(template: Tooltip): this {
        return this.chain(() => this.current.tooltipTemplate = template)
    }

    data(data: ItemData | undefined): this {
        return this.chain(() => this.current.data = data ?? null)
    }

    color(color: string): this {
        return this.chain(() => this.current.color = color)
    }

    stroke(color: string): this {
        return this.chain(() => this.current.stroke = color)
    }

    layer(layer: number): this {
        return this.chain(() => this.current.layer = layer)
    }

    fixed(value = true): this {
        return this.chain(() => {
            this.current.set(f.Fixed, value)
        })
    }

    key(value: string): this {
        return this.chain(() => this.current.key = value)
    }

    ghost(value = true): this {
        return this.chain(() => {
            this.current.setGhost(value)
        })
    }

    axisValue(value: number): this {
        return this.chain(() => this.current.axisValue = value)
    }

    fade(value: boolean): this {
        return this.chain(() => {
            this.current.set(f.Fading, value)
        })
    }

    monochrome(): this {
        return this.chain(() => {
            this.current.set(f.Monochrome, true)
        })
    }

    contextMenu(): this {
        return this.chain(() => {
            this.current.set(f.ContextMenu, true)
        })
    }

    focusable(order: FocusOrder = FocusOrder.Chart): this {
        return this.chain(() => this.current.focusOrder = order)
    }

    onClick(action: () => void): this {
        return this.chain(() => this.current.onClick = action)
    }
}