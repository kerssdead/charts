import type { ImageResources } from '@/helpers/Images'
import CanvasItemPainters from '@/render/canvas/CanvasItemPainters'
import type RenderItem from '@/types/RenderItem'

const painters = new CanvasItemPainters()

const images = { getImage: () => null } as unknown as ImageResources

export function paint(ctx: unknown, item: RenderItem, resources: ImageResources = images): void {
    painters.draw(ctx as CanvasRenderingContext2D, item, resources)
}