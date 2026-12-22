import { AnimationTiming } from '@/static/constants/Index'
import HoverProgress from '@/types/HoverProgress'

export default class HoverMap<K> {
    isAnimating = false

    private items = new Map<K, HoverProgress>()

    update(targets: Iterable<[K, boolean]>, now: DOMHighResTimeStamp, isInstant = false): boolean {
        const items = new Map<K, HoverProgress>()

        let isChanged = false

        this.isAnimating = false

        for (const [key, isOver] of targets) {
            const hover = this.items.get(key) ?? new HoverProgress()

            isChanged = hover.step(isOver, now, AnimationTiming.button, isInstant) || isChanged

            this.isAnimating ||= hover.isAnimating

            items.set(key, hover)
        }

        this.items = items

        return isChanged
    }

    get(key: K): HoverProgress | undefined {
        return this.items.get(key)
    }

    keys(): MapIterator<K> {
        return this.items.keys()
    }

    entries(): MapIterator<[K, HoverProgress]> {
        return this.items.entries()
    }

    value(key: K): number {
        return this.items.get(key)?.value ?? 0
    }

    clear(): void {
        this.items.clear()
        this.isAnimating = false
    }
}