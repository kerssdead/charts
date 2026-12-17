import type { QueueAction } from '@/builders/QueueItemsBuilder'
import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import type Units from '@/helpers/Units'
import { AXIS_TITLE_FONT, BOTTOM_PADDING, LEFT_PADDING, TOP_BASELINE_GAP } from '@/render/plot/PlotConstants'
import type PlotLayout from '@/render/plot/PlotLayout'
import { CANVAS_CENTER, COORDS_MAX_Y } from '@/static/constants/Index'
import { TextBaseline } from '@/static/Enums'
import type PlotData from '@/types/data/PlotData'

export default class PlotTitles {
    constructor(
        private readonly data: PlotData,
        private readonly units: Units,
        private readonly layout: PlotLayout,
    ) {
    }

    getItems(): QueueAction {
        if (this.data.simple) {
            return QueueItemsBuilder.empty
        }

        const { leftTitle, bottomTitle } = this.layout

        return (items: QueueItemsBuilder) => {
            if (leftTitle) {
                items.text(leftTitle)
                    .position(this.units.x(LEFT_PADDING + TOP_BASELINE_GAP), COORDS_MAX_Y / 2)
                    .baseline(TextBaseline.Top)
                    .size(AXIS_TITLE_FONT)
                    .rotate(Math.PI * 1.5)
                    .key('axis-title-left')
            }

            if (bottomTitle) {
                items.text(bottomTitle)
                    .position(CANVAS_CENTER.x, COORDS_MAX_Y - this.units.y(BOTTOM_PADDING + AXIS_TITLE_FONT / 2))
                    .size(AXIS_TITLE_FONT)
                    .key('axis-title-bottom')
            }
        }
    }
}