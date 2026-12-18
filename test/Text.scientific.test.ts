import { scientific } from '@/helpers/Text'

describe('Getting scientific number', () => {
    it('Should format value', () => {
        expect(scientific(1.2e41, 'en-US'))
            .toBe('1.2E41')
    })

    it('Should round to one fraction digit', () => {
        expect(scientific(123456, 'en-US'))
            .toBe('1.2E5')
    })

    it('Should format zero', () => {
        expect(scientific(0, 'en-US'))
            .toBe('0')
    })
})