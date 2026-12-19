import { getSectorsWithSmallGroupedIntoOther } from '@/render/pie/PieSlices'
import Sector from '@/types/Sector'

import { isDisabledByFlag } from './ViewStateTestData'

const isSmall = (sector: Sector) => sector.value !== null && sector.value < 10

const group = (sectors: Sector[]) => {
    return getSectorsWithSmallGroupedIntoOther(sectors, isDisabledByFlag, isSmall, { otherColor: '#888888' })
}

describe('Getting sectors with small grouped into other', () => {
    it('Should replace small sectors with other sector at the end', () => {
        const sectors = [
            new Sector({ id: 'a', value: 1 }),
            new Sector({ id: 'b', value: 100 }),
            new Sector({ id: 'c', value: 2 }),
        ]

        const result = group(sectors)

        expect(result.map(keyedSector => keyedSector.key))
            .toEqual(['b', 'other'])
        expect(result[1].sector.label)
            .toBe('Other')
        expect(result[1].sector.value)
            .toBe(3)
        expect(result[1].sector.color)
            .toBe('#888888')
        expect(result[1].groupedSectors)
            .toEqual([sectors[0], sectors[2]])
    })

    it('Should not group single small sector', () => {
        const sectors = [new Sector({ id: 'a', value: 1 }), new Sector({ id: 'b', value: 100 })]

        expect(group(sectors).map(keyedSector => keyedSector.key))
            .toEqual(['a', 'b'])
    })

    it('Should not group disabled and zero sectors', () => {
        const sectors = [
            new Sector({ id: 'a', value: 1 }),
            new Sector({ id: 'b', value: 2, disabled: true }),
            new Sector({ id: 'c', value: 0 }),
            new Sector({ id: 'd', value: 100 }),
        ]

        expect(group(sectors).map(keyedSector => keyedSector.key))
            .toEqual(['a', 'b', 'c', 'd'])
    })
})