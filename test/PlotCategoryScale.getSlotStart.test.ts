import PlotCategoryScale from '@/render/plot/PlotCategoryScale'
import { getSlots } from '@/render/plot/PlotSlots'
import { PlotAxisType } from '@/static/Enums'
import PlotSeries from '@/types/PlotSeries'

import { CONTINUOUS_AXIS, CONTINUOUS_SLOTS } from './PlotCategoryScaleTestData'

const slots = getSlots(
    [new PlotSeries({ values: Array.from({ length: 4 }, (_, i) => ({ x: i, y: 1 })) })],
    PlotAxisType.Number,
)

describe('Getting plot category slot start', () => {
    it('Should place slots after gaps from left', () => {
        const scale = PlotCategoryScale.fromLeft(slots, 100, 1000)

        expect(scale.getSlotStart(0))
            .toBe(130)
        expect(scale.getSlotStart(1))
            .toBe(372.5)
        expect(scale.getSlotStart(3) + scale.step)
            .toBe(1070)
    })

    it('Should place slots after gaps from bottom upwards', () => {
        const scale = PlotCategoryScale.fromBottom(slots, 1000, 1000)

        expect(scale.getSlotStart(0))
            .toBe(970)
        expect(scale.getSlotStart(1))
            .toBe(727.5)
        expect(scale.getSlotStart(3) - scale.step)
            .toBe(30)
    })

    it('Should center continuous slots around their value', () => {
        expect(PlotCategoryScale.fromLeft(CONTINUOUS_SLOTS, 0, 1000, CONTINUOUS_AXIS).getSlotStart(1))
            .toBe(215)
        expect(PlotCategoryScale.fromBottom(CONTINUOUS_SLOTS, 1000, 1000, CONTINUOUS_AXIS).getSlotStart(1))
            .toBe(785)
    })
})