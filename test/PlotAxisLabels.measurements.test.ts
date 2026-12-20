import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import TextContext from '@/helpers/TextContext'
import Units from '@/helpers/Units'
import PlotAxisLabels from '@/render/plot/PlotAxisLabels'
import PlotLayout from '@/render/plot/PlotLayout'
import PlotSeriesGroups from '@/render/plot/PlotSeriesGroups'
import { PlotAxisType, PlotType } from '@/static/Enums'
import type PlotData from '@/types/data/PlotData'
import PlotSeries from '@/types/PlotSeries'

const UNITS = new Units({ x: 5000 / 900, y: 5000 / 500 })

function categoryKeys(data: PlotData, textContext: TextContext): string[] {
    const groups = new PlotSeriesGroups(data.values, () => false)
    const layout = new PlotLayout(data, UNITS, groups, textContext)
    const labels = new PlotAxisLabels(data, UNITS, layout, groups)

    return QueueItemsBuilder.build(items => {
        labels.addItems(items)
    })
        .map(item => item.key ?? '')
        .filter(key => key.startsWith('x-category-'))
}

describe('Plot axis text measurement invalidation', () => {
    it('Should recalculate category widths after TextContext measurements are cleared', () => {
        let widthScale = .1
        const textContext = new TextContext('en-US', undefined, undefined, {
            measure: (text, fontSize) => text.length * fontSize * widthScale,
        })
        const data = {
            xType: PlotAxisType.Text,
            values: [new PlotSeries({
                type: PlotType.Line,
                label: 'Series',
                values: Array.from({ length: 40 }, (_, index) => ({ x: `Category ${ String(index) }`, y: index })),
            })],
        } as PlotData
        const before = categoryKeys(data, textContext)

        widthScale = 10
        textContext.clearMeasurements()

        expect(categoryKeys(data, textContext).length)
            .toBeLessThan(before.length)
    })
})