import { mergeKeyFlags, toggleKey } from '@/helpers/KeySets'

interface Identified {
    id: string
}

export default class ToggleSet<T extends Identified> {
    private keys = new Set<string>()

    has(item: T): boolean {
        return this.keys.has(item.id)
    }

    toggle(item: T): void {
        toggleKey(this.keys, item.id)
    }

    clear(): void {
        this.keys.clear()
    }

    apply(items: T[], getFlag: (item: T) => boolean | undefined): void {
        this.keys = mergeKeyFlags(items.map(item => [item.id, getFlag(item)]), this.keys)
    }
}