import ItemChanges from '@/render/ItemChanges'
import type { RenderFrame } from '@/render/RenderingBackend'
import { ItemFlag as f } from '@/static/ItemFlag'
import type { ThemePalette } from '@/Theme'
import type CanvasWindow from '@/types/CanvasWindow'
import type Point from '@/types/Point'
import type RenderItem from '@/types/RenderItem'

type MutableRenderFrame = { -readonly [Key in keyof RenderFrame]: RenderFrame[Key] }

const OUTSIDE: Point = { x: -Infinity, y: -Infinity }

const EMPTY_ITEMS: readonly RenderItem[] = []

export default class Queue {
    private queue: RenderItem[] = []

    private isSorted = true

    private readonly hoveredGroups = new Set<string>()

    private readonly changes = new ItemChanges()

    private frame: MutableRenderFrame | null = null

    private hasRemovable = false

    ratio = 1

    version = 0

    isAnimating = false

    get items(): readonly RenderItem[] {
        return this.queue
    }

    get renderingFrame(): RenderFrame | null {
        return this.frame
    }

    prepare({ now, window, screen, theme }: {
        now: DOMHighResTimeStamp
        window: CanvasWindow
        screen: CanvasWindow
        theme: ThemePalette
    }): RenderFrame {
        const items = this.getSorted()
        let isAnimating = false
        let hasRemovable = false

        for (const item of items) {
            item.prepare(item.is(f.Fixed) ? screen : window, screen, now, theme)

            if (item.is(f.Removable)) {
                hasRemovable = true
            } else if (item.animation.isInitializing || item.animation.isMorphing) {
                isAnimating = true
            }
        }

        this.isAnimating = isAnimating
        this.hasRemovable = hasRemovable
        const frame = this.frame ??= {
            items,
            screenWidth: screen.width,
            screenHeight: screen.height,
            version: this.version,
            ratio: this.ratio,
            changed: null,
            hoveredGroups: this.hoveredGroups,
            isAnimating,
        }

        frame.items = items
        frame.screenWidth = screen.width
        frame.screenHeight = screen.height
        frame.version = this.version
        frame.ratio = this.ratio
        frame.changed = this.changes.findChangedSpan(items)
        frame.isAnimating = isAnimating

        return frame
    }

    completeFrame(): void {
        if (this.hasRemovable) {
            this.removeWhere(item => item.is(f.Removable))
        }

        this.hasRemovable = false
    }

    markChanged(): void {
        this.version++
    }

    animate(pointer: Point | null, now: DOMHighResTimeStamp, isInstant = false): boolean {
        const point = pointer ?? OUTSIDE
        const hoveredGroups = this.hoveredGroups

        hoveredGroups.clear()

        const top = this.findTop(item => item.canHoverGroupAt(point))

        if (top?.hoverGroup) {
            hoveredGroups.add(top.hoverGroup)
        }

        let isAnimating = false

        this.changes.beginStep()

        for (const item of this.queue) {
            if (item.animate(point, now, hoveredGroups, isInstant)) {
                isAnimating = true
                this.changes.add(item)
            }
        }

        return isAnimating
    }

    findTop(predicate: (item: RenderItem) => boolean): RenderItem | undefined {
        const items = this.getSorted()

        for (let i = items.length - 1; i >= 0; i--) {
            if (predicate(items[i])) {
                return items[i]
            }
        }

        return undefined
    }

    findTooltip(point: Point): RenderItem | undefined {
        const items = this.getSorted()

        let best: RenderItem | undefined
        let bestDistance = Infinity

        for (let i = items.length - 1; i >= 0; i--) {
            const item = items[i]

            if (!item.hasTooltipAt(point)) {
                continue
            }

            const distance = item.tooltipDistanceAt(point)

            if (distance === null) {
                return best ?? item
            }

            if (distance < bestDistance) {
                best = item
                bestDistance = distance
            }
        }

        return best
    }

    add(items: RenderItem[]): void {
        if (items.length === 0) {
            return
        }

        for (const item of items) {
            this.queue.push(item)
        }

        this.isSorted = false
        this.version++
    }

    remove(items: ReadonlySet<RenderItem>): void {
        if (items.size === 0) {
            return
        }

        this.removeWhere(item => items.has(item))
    }

    clear(): void {
        this.changes.clear()
        this.queue = []
        this.isSorted = true
        this.version++

        if (this.frame) {
            this.frame.items = EMPTY_ITEMS
        }
    }

    private removeWhere(predicate: (item: RenderItem) => boolean): void {
        let count = 0

        for (const item of this.queue) {
            if (!predicate(item)) {
                this.queue[count++] = item
            }
        }

        if (count !== this.queue.length) {
            this.version++
        }

        this.queue.length = count
    }

    private getSorted(): RenderItem[] {
        if (!this.isSorted) {
            this.queue.sort((a, b) => a.layer - b.layer)
            this.isSorted = true
        }

        return this.queue
    }
}