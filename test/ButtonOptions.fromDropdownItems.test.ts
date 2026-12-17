import noop from '@/helpers/Noop'
import { fromDropdownItems } from '@/types/ButtonOptions'

describe('Building buttons from dropdown items', () => {
    const divider = { text: '', action: () => {
        noop()
    }, isDivider: true }

    it('Should return empty array for undefined items', () => {
        expect(fromDropdownItems())
            .toEqual([])
    })

    it('Should collapse dividers and trim them at edges', () => {
        const buttons = fromDropdownItems([
            divider,
            { text: 'A', action: () => {
                noop()
            } },
            divider,
            divider,
            { text: 'B', action: () => {
                noop()
            } },
            divider,
        ])

        expect(buttons.map(button => button.isDivider ? '-' : button.text))
            .toEqual(['A', '-', 'B'])
    })

    it('Should skip items by condition', () => {
        const buttons = fromDropdownItems([
            { text: 'A', action: () => {
                noop()
            }, condition: data => data?.type === 'visible' },
            divider,
            { text: 'B', action: () => {
                noop()
            }, condition: data => data?.type !== 'visible' },
        ], { type: 'visible' })

        expect(buttons.map(button => button.text))
            .toEqual(['A'])
    })

    it('Should pass data to action', () => {
        const action = jest.fn()
        const data = { id: '1' }

        fromDropdownItems([{ text: 'A', action }], data)[0].action()

        expect(action)
            .toHaveBeenCalledWith(data)
    })

    it('Should use a divider that does nothing when run', () => {
        const button = fromDropdownItems([{ text: 'A', action: () => {
            noop()
        } }, divider, { text: 'B', action: () => {
            noop()
        } }])
            .find(item => item.isDivider)

        if (!button) {
            throw new Error('Expected a divider button')
        }

        expect(() => {
            button.action()
        })
            .not.toThrow()
    })
})