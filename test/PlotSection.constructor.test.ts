import PlotSection from '@/render/plot/PlotSection'
import { getSlots } from '@/render/plot/PlotSlots'
import { PlotAxisType, PlotOrientation, PlotScaleType } from '@/static/Enums'
import PlotSeries from '@/types/PlotSeries'

import { CONTINUOUS_AXIS, CONTINUOUS_SLOTS } from './PlotCategoryScaleTestData'

const SLOTS = getSlots(
    [new PlotSeries({ values: Array.from({ length: 4 }, (_, i) => ({ x: i, y: 1 })) })],
    PlotAxisType.Number,
)

const BAND = { top: 100, bottom: 1100 }

const create = (orientation: PlotOrientation, values = [0, 50, 100]) => {
    return new PlotSection({ orientation, slots: SLOTS, axisValues: values, band: BAND, left: 50, width: 1000 })
}

describe('Creating plot section', () => {
    it('Should place vertical categories from left and values from bottom', () => {
        const section = create(PlotOrientation.Vertical)

        expect(section.categoryScale.getSlotStart(0))
            .toBe(80)
        expect(section.valueScale.getCoordinate(100))
            .toBe(100)
    })

    it('Should place horizontal categories from bottom and values from left', () => {
        const section = create(PlotOrientation.Horizontal)

        expect(section.categoryScale.getSlotStart(0))
            .toBe(1070)
        expect(section.valueScale.getCoordinate(100))
            .toBe(1050)
    })

    it('Should put baseline at zero value', () => {
        expect(create(PlotOrientation.Vertical).baseline)
            .toBe(1100)
        expect(create(PlotOrientation.Vertical, [-50, 0, 50]).baseline)
            .toBe(600)
        expect(create(PlotOrientation.Horizontal).baseline)
            .toBe(50)
    })

    it('Should keep band', () => {
        expect(create(PlotOrientation.Vertical).band)
            .toBe(BAND)
    })

    it('Should put log baseline at band bottom', () => {
        const section = new PlotSection({
            orientation: PlotOrientation.Vertical,
            slots: SLOTS,
            axisValues: [1, 10, 100],
            band: BAND,
            left: 50,
            width: 1000,
            valueScaleType: PlotScaleType.Log,
        })

        expect(section.baseline)
            .toBe(1100)
        expect(section.valueScale.getCoordinate(10))
            .toBe(600)
    })

    it('Should place categories by continuous axis', () => {
        const section = new PlotSection({
            orientation: PlotOrientation.Vertical,
            slots: CONTINUOUS_SLOTS,
            axisValues: [0, 100],
            band: BAND,
            left: 0,
            width: 1000,
            continuousAxis: CONTINUOUS_AXIS,
        })

        expect(section.categoryScale.getSlotCenter(1))
            .toBe(300)
    })
})