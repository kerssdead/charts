import { createTextResources } from '@/static/TextResources'
import Translations from '@/static/Translations'

describe('Creating localized text resources', () => {
    it('Should use English texts by default', () => {
        expect(createTextResources().reset)
            .toBe('Reset')
    })

    it('Should use the translation of the locale language', () => {
        expect(createTextResources('fr').reset)
            .toBe(Translations.fr.reset)
    })

    it('Should ignore region, case and separator style', () => {
        expect(createTextResources('DE_at').reset)
            .toBe(Translations.de.reset)
    })

    it('Should prefer a regional translation', () => {
        expect(createTextResources('zh-TW').reset)
            .toBe(Translations['zh-tw'].reset)
    })

    it('Should use Simplified Chinese for mainland locales', () => {
        expect(createTextResources('zh-CN').reset)
            .toBe(Translations.zh.reset)
    })

    it('Should use English for languages without translation', () => {
        expect(createTextResources('sv').reset)
            .toBe('Reset')
    })

    it('Should prefer custom strings over the translation', () => {
        const texts = createTextResources('fr', { reset: 'Recommencer' })

        expect([texts.reset, texts.copy])
            .toEqual(['Recommencer', Translations.fr.copy])
    })

    it('Should apply custom strings without locale', () => {
        expect(createTextResources(undefined, { reset: 'Clear' }).reset)
            .toBe('Clear')
    })

    it('Should not take translations from object prototype names', () => {
        expect(createTextResources('constructor').reset)
            .toBe('Reset')
    })

    it('Should isolate text resources between chart settings', () => {
        const french = createTextResources('fr', { reset: 'Effacer' })
        const german = createTextResources('de', { reset: 'Leeren' })

        expect([french.reset, german.reset, french.copy])
            .toEqual(['Effacer', 'Leeren', Translations.fr.copy])
    })
})