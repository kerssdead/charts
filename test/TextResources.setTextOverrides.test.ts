import TextResources, { createTextResources } from '@/static/TextResources'

describe('Setting text overrides', () => {
    it('Should return default texts without overrides', () => {
        expect([TextResources.noData, TextResources.sortAscending, TextResources.sortDescending])
            .toEqual(['No data', ' ▲', ' ▼'])
    })

    it('Should return overridden text and keep others', () => {
        const texts = createTextResources(undefined, { noData: 'Empty' })

        expect([texts.noData, texts.total])
            .toEqual(['Empty', 'Total'])
    })

    it('Should replace previous overrides', () => {
        const first = createTextResources(undefined, { noData: 'Empty' })
        const second = createTextResources(undefined, { total: 'Sum' })

        expect([first.noData, first.total, second.noData, second.total])
            .toEqual(['Empty', 'Total', 'No data', 'Sum'])
    })

    it('Should reset overrides', () => {
        expect(createTextResources().noData)
            .toBe('No data')
    })

    it('Should list every text key', () => {
        expect(Object.keys(TextResources))
            .toContain('somethingWentWrong')
    })
})