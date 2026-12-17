import type Queue from '@/render/Queue'
import type Frame from '@/renderer/Frame'
import type RenderItem from '@/types/RenderItem'

export default abstract class Overlay {
    protected items = new Set<RenderItem>()

    abstract update(frame: Frame): boolean

    abstract clear(queue: Queue): void

    protected show(queue: Queue, items: RenderItem[]): void {
        queue.remove(this.items)
        queue.add(items)

        this.items = new Set(items)
    }

    protected remove(queue: Queue): void {
        queue.remove(this.items)

        this.items.clear()
    }
}