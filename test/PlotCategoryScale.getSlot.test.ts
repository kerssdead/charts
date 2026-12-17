import PlotCategoryScale from '@/render/plot/PlotCategoryScale'
import { getSlots } from '@/render/plot/PlotSlots'
import { PlotAxisType } from '@/static/Enums'
import PlotSeries from '@/types/PlotSeries'

const scale = PlotCategoryScale.fromLeft(
    getSlots([new PlotSeries({ values: [{ x: 'a', y: 1 }, { x: 'b', y: 1 }] })], PlotAxisType.Text),
    0,
    1000,
)

describe('Getting plot category slot', () => {
    it('Should find slot of point x', () => {
        expect(scale.getSlot({ x: 'b', y: 5 }))
            .toBe(1)
    })

    it('Should fail for unknown x', () => {
        expect(() => scale.getSlot({ x: 'z', y: 5 }))
            .toThrow('Unknown plot slot')
    })
})