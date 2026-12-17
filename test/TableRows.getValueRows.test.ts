import { getValueRows } from '@/export/TableRows'
import Value from '@/types/base/Value'
import type PieData from '@/types/data/PieData'
import type TreeData from '@/types/data/TreeData'
import { getTreeSum } from '@/types/data/TreeData'
import Sector from '@/types/Sector'

import { isDisabledByFlag } from './ViewStateTestData'

describe('Getting value rows for decomposition', () => {
    it('Should has 3 rows for circular chart', () => {
        const data = {
            values: [
                new Sector({
                    value: 1,
                    label: 'Sector 1',
                }),
                new Sector({
                    value: 2,
                    label: 'Sector 2',
                }),
                new Sector({
                    value: 3,
                    label: 'Sector 3',
                }),
            ],
        } as PieData

        expect(getValueRows(data.values, isDisabledByFlag).values.length)
            .toBe(3)
    })

    it('Should has 3 rows for tree map', () => {
        const data = {
            values: [
                new Value({
                    value: 1,
                    label: 'Cell 1',
                }),
                new Value({
                    value: 2,
                    label: 'Cell 2',
                }),
                new Value({
                    value: 3,
                    label: 'Cell 3',
                }),
            ],
        } as TreeData

        expect(getValueRows(data.values, isDisabledByFlag).values.length)
            .toBe(3)
    })

    it('Should sum tree map sectors', () => {
        const data = {
            values: [
                new Value({
                    label: 'Group',
                    sectors: [{ value: 2 }, { value: 3 }, { value: -1 }],
                }),
            ],
        } as TreeData

        expect(getValueRows(data.values, isDisabledByFlag, getTreeSum).values[0].values.get('Value'))
            .toBe(5)
    })

    it('Should keep value color and disabled state', () => {
        const data = {
            values: [
                new Sector({
                    value: 1,
                    label: 'Sector 1',
                    color: '#ff0000',
                    disabled: true,
                }),
            ],
        } as PieData

        const row = getValueRows(data.values, isDisabledByFlag).values[0]

        expect([row.color, row.disabled])
            .toEqual(['#ff0000', true])
    })

    it('Should name unlabeled values with empty text', () => {
        const values = [new Sector({ value: 1 }), new Sector({ value: 2, label: 'Part' })]

        expect(getValueRows(values, isDisabledByFlag).values.map(row => row.name))
            .toEqual(['', 'Part'])
    })
})