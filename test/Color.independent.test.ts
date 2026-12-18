jest.mock('@/helpers/Text', () => {
    throw new Error('Text measurement was loaded')
})

import { hexToRgb } from '@/helpers/Color'

describe('Independent color calculations', () => {
    it('Should parse hex colors without loading text measurement', () => {
        expect(hexToRgb('#abc'))
            .toEqual({ r: 170, g: 187, b: 204 })
    })
})