import { getSortIndicator } from '@/render/treeBar/TreeBarSorting'
import { createTextResources } from '@/static/TextResources'

describe('Getting tree bar sort indicator', () => {
    it('Should be empty for not sorted column', () => {
        expect(getSortIndicator('amount', 'code', false))
            .toBe('')
        expect(getSortIndicator('amount'))
            .toBe('')
    })

    it('Should show sort direction for sorted column', () => {
        expect([getSortIndicator('amount', 'amount', false), getSortIndicator('amount', 'amount', true)])
            .toEqual([' ▲', ' ▼'])
    })

    it('Should use localized glyphs', () => {
        const texts = createTextResources(undefined, { sortAscending: ' ^', sortDescending: ' v' })

        expect([getSortIndicator('amount', 'amount', false, texts), getSortIndicator('amount', 'amount', true, texts)])
            .toEqual([' ^', ' v'])
    })
})