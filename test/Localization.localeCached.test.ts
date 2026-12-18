import { localeCached } from '@/static/Localization'

describe('Caching by locale', () => {
    it('Should create the value once for each explicit locale', () => {
        const create = jest.fn((locale: string | undefined) => ({ locale }))
        const get = localeCached(create)

        expect([get('fr'), get('fr'), get('de'), get()])
            .toEqual([{ locale: 'fr' }, { locale: 'fr' }, { locale: 'de' }, { locale: undefined }])
        expect(create)
            .toHaveBeenCalledTimes(3)
    })

    it('Should keep separate caches for independent formatters', () => {
        const first = localeCached(locale => ({ owner: 'first', locale }))
        const second = localeCached(locale => ({ owner: 'second', locale }))

        expect([first('fr'), second('fr')])
            .toEqual([{ owner: 'first', locale: 'fr' }, { owner: 'second', locale: 'fr' }])
    })
})