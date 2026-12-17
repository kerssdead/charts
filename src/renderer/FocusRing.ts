import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { withAlpha } from '@/helpers/Color'
import Rectangle from '@/helpers/Rectangle'
import Units from '@/helpers/Units'
import type Queue from '@/render/Queue'
import type Frame from '@/renderer/Frame'
import Overlay from '@/renderer/Overlay'
import { Layer } from '@/static/constants/Index'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import type RectangleDimensions from '@/types/RectangleDimensions'

const RADIUS = 4

const FILL_ALPHA = .12

export default class FocusRing extends Overlay {
    private shown: RectangleDimensions | null = null

    constructor(private readonly getBounds: () => Bounds | null) {
        super()
    }

    update({ queue, screen, theme }: Frame): boolean {
        const bounds = this.getBounds()

        if (!bounds || screen.width <= 0 || screen.height <= 0) {
            this.clear(queue)

            return false
        }

        const area = {
            x: bounds.left,
            y: bounds.top,
            width: bounds.right - bounds.left,
            height: bounds.bottom - bounds.top,
        }

        if (this.shown && Rectangle.same(this.shown, area)) {
            return false
        }

        const units = Units.fromSize(screen.width, screen.height)

        this.shown = area

        this.show(queue, QueueItemsBuilder.build((items: QueueItemsBuilder) => {
            items.rect()
                .box(units, area)
                .round(units.x(RADIUS))
                .fill()
                .color(withAlpha(theme.text, FILL_ALPHA))
                .stroke(theme.text)
                .layer(Layer.Legend + 3)
                .fixed()
        }))

        return false
    }

    clear(queue: Queue): void {
        this.shown = null

        this.remove(queue)
    }
}