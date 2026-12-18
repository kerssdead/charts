import { clamp, lerp } from '@/helpers/Geometry'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'

const screenAreas = new WeakMap<object, RectangleDimensions>()

const Rectangle = {
    rect(x = 0, y = 0, width = 0, height = 0): DOMRect {
        if (typeof DOMRect === 'function') {
            return new DOMRect(x, y, width, height)
        }

        return {
            x,
            y,
            width,
            height,
            top: y,
            right: x + width,
            bottom: y + height,
            left: x,
            toJSON() {
                return { x, y, width, height, top: y, right: x + width, bottom: y + height, left: x }
            },
        }
    },

    empty(): RectangleDimensions {
        return { x: 0, y: 0, width: 0, height: 0 }
    },

    screenArea(screen: RectangleDimensions): RectangleDimensions {
        let area = screenAreas.get(screen)

        if (!area) {
            area = Rectangle.empty()
            screenAreas.set(screen, area)
        }

        area.width = screen.width
        area.height = screen.height

        return area
    },

    copy({ x, y, width, height }: RectangleDimensions): RectangleDimensions {
        return { x, y, width, height }
    },

    same(a: RectangleDimensions, b: RectangleDimensions): boolean {
        return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
    },

    lerp(from: RectangleDimensions, to: RectangleDimensions, t: number): RectangleDimensions {
        return {
            x: lerp(from.x, to.x, t),
            y: lerp(from.y, to.y, t),
            width: lerp(from.width, to.width, t),
            height: lerp(from.height, to.height, t),
        }
    },

    toBounds({ x, y, width, height }: RectangleDimensions): Bounds {
        return { left: x, top: y, right: x + width, bottom: y + height }
    },

    contains(rect: RectangleDimensions, point: Point | null): boolean {
        return !!point
               && rect.x <= point.x && point.x <= rect.x + rect.width
               && rect.y <= point.y && point.y <= rect.y + rect.height
    },

    containsRounded(rect: RectangleDimensions, cornerRadius: number, point: Point): boolean {
        const { x, y, width, height } = rect
        const radius = Math.min(cornerRadius, width / 2, height / 2)

        const dx = point.x - clamp(point.x, x + radius, x + width - radius)
        const dy = point.y - clamp(point.y, y + radius, y + height - radius)

        return dx * dx + dy * dy <= radius * radius
    },

    containsRoundedBox(rect: RectangleDimensions, cornerRadius: number, box: RectangleDimensions): boolean {
        const right = box.x + box.width
        const bottom = box.y + box.height

        return Rectangle.containsRounded(rect, cornerRadius, { x: box.x, y: box.y })
               && Rectangle.containsRounded(rect, cornerRadius, { x: right, y: box.y })
               && Rectangle.containsRounded(rect, cornerRadius, { x: box.x, y: bottom })
               && Rectangle.containsRounded(rect, cornerRadius, { x: right, y: bottom })
    },
}

export default Rectangle