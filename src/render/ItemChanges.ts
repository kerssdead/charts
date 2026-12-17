import { ItemFlag as f } from '@/static/ItemFlag'
import type RenderItemBase from '@/types/interfaces/RenderItemBase'
import type RenderItem from '@/types/RenderItem'
import type Span from '@/types/Span'

type ShapeChanges = Map<RenderItemBase, boolean>

export default class ItemChanges {
    private current = new Set<RenderItem>()

    private previous = new Set<RenderItem>()

    beginStep(): void {
        const previous = this.previous

        this.previous = this.current
        this.current = previous
        this.current.clear()
    }

    add(item: RenderItem): void {
        this.current.add(item)
    }

    clear(): void {
        this.current.clear()
        this.previous.clear()
    }

    findChangedSpan(items: readonly RenderItem[]): Span | null {
        const ownChanges: ShapeChanges = new Map()

        for (const item of items) {
            ownChanges.set(item.shape, this.isChangedItself(item))
        }

        const changes: ShapeChanges = new Map()

        let start = -1
        let end = -1

        for (let i = 0; i < items.length; i++) {
            if (!isChanged(items[i].shape, ownChanges, changes)) {
                continue
            }

            if (start < 0) {
                start = i
            }

            end = i
        }

        return start < 0 ? null : { start, end }
    }

    private isChangedItself(item: RenderItem) {
        return this.current.has(item)
               || this.previous.has(item)
               || item.isInitializing
               || item.animation.isMorphing
               || item.is(f.Removable)
               || !item.shape.canBeCached()
    }
}

function isChanged(shape: RenderItemBase, ownChanges: ShapeChanges, changes: ShapeChanges): boolean {
    const isKnown = changes.get(shape)

    if (isKnown !== undefined) {
        return isKnown
    }

    changes.set(shape, true)

    const isDependencyChanged = shape.getDependencies()
        .some(dependency => isChanged(dependency, ownChanges, changes))
    const isShapeChanged = (ownChanges.get(shape) ?? true) || isDependencyChanged

    changes.set(shape, isShapeChanged)

    return isShapeChanged
}