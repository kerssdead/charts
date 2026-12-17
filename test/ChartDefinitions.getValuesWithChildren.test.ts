import { getValuesWithChildren } from '@/charts/ChartDefinitions'
import { ChartType } from '@/static/Enums'
import type ChartItem from '@/types/ChartItem'
import Sector from '@/types/Sector'
import TreeBarRow from '@/types/TreeBarRow'

describe('Getting values with children', () => {
    it('Should get top level values of flat charts', () => {
        const values = [new Sector({ id: 'a' }), new Sector({ id: 'b' })]

        expect(getValuesWithChildren({ type: ChartType.Pie, data: { values } }))
            .toEqual(values)
    })

    it('Should get nested tree bar rows', () => {
        const child = new TreeBarRow({ id: 'b' })
        const parent = new TreeBarRow({ id: 'a', children: [child] })

        expect(getValuesWithChildren({ type: ChartType.TreeBar, data: { values: [parent] } }))
            .toEqual([parent, child])
    })

    it('Should get no values for heat map cells', () => {
        const values = [{ x: 'a', y: 'p', value: 1 }]

        expect(getValuesWithChildren({ type: ChartType.HeatMap, data: { values } as unknown as ChartItem['data'] }))
            .toEqual([])
    })

    it('Should get no values for chart without data', () => {
        expect(getValuesWithChildren({ type: ChartType.Pie } as ChartItem))
            .toEqual([])
    })

    it('Should get no values for chart data without values', () => {
        expect(getValuesWithChildren({ type: ChartType.Pie, data: {} } as ChartItem))
            .toEqual([])
    })
})