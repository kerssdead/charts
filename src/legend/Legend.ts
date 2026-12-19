import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import type ViewState from '@/charts/ViewState'
import { clamp } from '@/helpers/Geometry'
import Rectangle from '@/helpers/Rectangle'
import { stringWidth } from '@/helpers/Text'
import Units from '@/helpers/Units'
import { BUTTON_TEXT_PADDING, ITEM_HEIGHT, PADDING_X, PADDING_Y, RESET_KEY, SIDES } from '@/legend/LegendConstants'
import { addLegendEntry, addResetButton } from '@/legend/LegendItems'
import type { LegendEntry } from '@/legend/LegendLayout'
import { getHorizontalPlacement, getVerticalPlacement } from '@/legend/LegendLayout'
import LegendMotion from '@/legend/LegendMotion'
import LegendValues from '@/legend/LegendValues'
import type Queue from '@/render/Queue'
import type Frame from '@/renderer/Frame'
import Overlay from '@/renderer/Overlay'
import { Layer } from '@/static/constants/Index'
import { LegendPlace } from '@/static/Enums'
import TextResources from '@/static/TextResources'
import type { ThemePalette } from '@/Theme'
import { hoverBackground } from '@/Theme'
import type Value from '@/types/base/Value'
import type ChartSettings from '@/types/ChartSettings'
import HoverMap from '@/types/HoverMap'
import type Paddings from '@/types/Paddings'
import { NO_PADDINGS } from '@/types/Paddings'
import type Point from '@/types/Point'
import type RenderItem from '@/types/RenderItem'
import type Size from '@/types/Size'

export default class Legend extends Overlay {
    private area?: DOMRect

    private entries: LegendEntry[] = []

    private button?: DOMRect

    private size?: Size

    private units: Units = Units.fromSize(1, 1)

    private top = 0

    private readonly backgrounds = new Map<string, RenderItem>()

    private readonly hover = new HoverMap<string>()

    private isDirty = true

    private readonly values: LegendValues

    private readonly motion: LegendMotion

    constructor(private settings: ChartSettings, viewState: ViewState, private readonly onChange?: () => void) {
        super()

        this.values = new LegendValues(settings, viewState)
        this.motion = new LegendMotion(value => this.values.getKey(value))
    }

    get reservedPaddings(): Paddings {
        return this.getReserved(this.area)
    }

    getAnimatedReservedPaddings(now: DOMHighResTimeStamp): Paddings {
        return this.getReserved(this.area && this.motion.getArea(this.area, this.motion.getProgress(now)))
    }

    get isMoving(): boolean {
        return this.motion.isMoving
    }

    private getReserved(area: DOMRect | undefined): Paddings {
        const reserved = { ...NO_PADDINGS }

        if (!area) {
            return reserved
        }

        const side: unknown = Reflect.get(SIDES, this.settings.legendPlace)
        const reservedSide = typeof side === 'string' && side in reserved ? side as keyof Paddings : 'bottom'

        reserved[reservedSide] = this.isVertical ? area.width : area.height

        return reserved
    }

    private get isVertical() {
        return this.settings.legendPlace === LegendPlace.Left
               || this.settings.legendPlace === LegendPlace.Right
    }

    private get buttonWidth() {
        return this.settings.disableInteractions
            ? 0
            : stringWidth(
                this.settings.textContext?.resources.reset ?? TextResources.reset,
                undefined,
                this.settings.textContext,
            ) + BUTTON_TEXT_PADDING
    }

    private get hasSize() {
        return !!this.size && this.size.width > 0 && this.size.height > 0
    }

    private get isAnimating() {
        return this.hover.isAnimating || this.isMoving || this.values.isToggling
    }

    applySettings(settings: ChartSettings): void {
        const previous = this.entries
        const previousArea = this.area

        this.settings = settings
        this.values.apply(settings)

        if (this.size) {
            this.resize(this.size.width, this.size.height, this.top)
        }

        if (previous.length > 0 && !settings.staticMode) {
            this.motion.move(previous, previousArea, this.entries)
            this.isDirty = true
        }
    }

    resize(width: number, height: number, top = 0): void {
        this.size = { width, height }
        this.units = Units.fromSize(width, height)
        this.top = top

        const options = {
            values: this.values.getVisible(),
            place: this.settings.legendPlace,
            top,
            buttonWidth: this.buttonWidth,
            textContext: this.settings.textContext,
            texts: this.settings.textContext?.resources,
        }
        const { area, entries } = this.isVertical
            ? getVerticalPlacement(this.size, options)
            : getHorizontalPlacement(this.size, options)

        this.area = area
        this.entries = entries

        this.button = this.settings.disableInteractions
                      || width < this.buttonWidth + PADDING_X * 2
                      || height < ITEM_HEIGHT
            ? undefined
            : Rectangle.rect(
                area.x + area.width - PADDING_X - this.buttonWidth,
                clamp(area.y + PADDING_Y, 0, Math.max(height - ITEM_HEIGHT, 0)),
                this.buttonWidth,
                ITEM_HEIGHT,
            )

        this.isDirty = true
    }

    update({ queue, mouse, now, theme, isInstant }: Frame): boolean {
        if (!this.area || !this.hasSize) {
            this.clear(queue)

            return false
        }

        this.motion.begin(now)
        this.values.updateToggles(now)

        const isHoverChanged = this.updateHover(mouse, now, isInstant)

        if (!this.isDirty && !this.motion.isStarted) {
            if (isHoverChanged) {
                this.updateBackgrounds(queue, theme)
            }

            return this.isAnimating
        }

        this.build(queue, this.area, this.motion.getProgress(now), theme)

        return this.isAnimating
    }

    clear(queue: Queue): void {
        this.isDirty = true
        this.backgrounds.clear()

        this.remove(queue)
    }

    destroy(queue: Queue): void {
        this.clear(queue)
        this.hover.clear()
        this.values.clear()
        this.entries = []
        this.area = undefined
    }

    private build(queue: Queue, area: DOMRect, progress: number, theme: ThemePalette) {
        this.clear(queue)

        const builder = new QueueItemsBuilder(false, this.settings.textContext, this.settings.canvasFactory)

        builder.rect()
            .box(this.units, this.motion.getArea(area, progress))
            .fill()
            .color(theme.canvasBackground)
            .layer(Layer.Legend)
            .fixed()
            .onClick(() => {
                this.isDirty = true
            })

        const resetBackground = this.button && addResetButton(builder, this.units, this.button, {
            hover: this.hover.value(RESET_KEY),
            onClick: () => {
                this.reset()
            },
            theme,
            textContext: this.settings.textContext,
            texts: this.settings.textContext?.resources,
        })
        const added = builder.build()

        if (resetBackground) {
            this.backgrounds.set(RESET_KEY, resetBackground)
        }

        this.entries.forEach(entry => {
            const current = this.motion.getCurrent(entry, progress)
            const alpha = this.motion.hasFrom(entry) ? 1 : progress
            const { items, background } = this.createEntry(current, this.hover.value(entry.value.id), alpha, theme)

            this.backgrounds.set(entry.value.id, background)

            added.push(...items)
        })

        for (const entry of this.motion.leaving) {
            added.push(...this.createEntry(entry, 0, 1 - progress, theme).items)
        }

        if (progress === 1) {
            this.motion.finish()
        }

        this.show(queue, added)

        this.isDirty = false
    }

    private createEntry(entry: LegendEntry, hover: number, alpha: number, theme: ThemePalette) {
        const builder = new QueueItemsBuilder(false, this.settings.textContext, this.settings.canvasFactory)
        const background = addLegendEntry(builder, this.units, entry, {
            hover,
            isDisabled: this.values.isDisabled(entry.value),
            onClick: () => {
                this.toggle(entry.value)
            },
            theme,
            textContext: this.settings.textContext,
            texts: this.settings.textContext?.resources,
        })
        const items = builder.build()

        for (const item of items) {
            item.animation.alpha = alpha
        }

        return { items, background }
    }

    private toggle(value: Value) {
        this.isDirty = true

        if (this.values.toggle(value)) {
            this.onChange?.()
        }
    }

    private reset() {
        this.values.reset()
        this.isDirty = true

        this.onChange?.()
    }

    private updateHover(mouse: Point | null, now: DOMHighResTimeStamp, isInstant: boolean) {
        const progress = this.motion.getProgress(now)

        const targets = this.entries.map((entry): [string, boolean] => {
            const { x, y, width } = this.motion.getCurrent(entry, progress)

            return [entry.value.id, Rectangle.contains({ x, y, width, height: ITEM_HEIGHT }, mouse)]
        })

        if (this.button) {
            targets.push([RESET_KEY, Rectangle.contains(this.button, mouse)])
        }

        return this.hover.update(targets, now, isInstant)
    }

    private updateBackgrounds(queue: Queue, theme: ThemePalette) {
        for (const [key, item] of this.backgrounds) {
            item.color = hoverBackground(theme, this.hover.value(key))
        }

        queue.markChanged()
    }
}