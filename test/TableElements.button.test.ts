import { button } from '@/export/TableElements'
import noop from '@/helpers/Noop'
import { TableClasses, Tag } from '@/static/Enums'

import type { FakeElement } from './FakeDocument'
import { installFakeDocument } from './FakeDocument'

describe('Creating table action button', () => {
    beforeEach(installFakeDocument)

    it('Should create a non-submitting button with text and action class', () => {
        const element = button('Copy', () => {
            noop()
        }) as unknown as FakeElement

        expect([element.tagName, element.type, element.textContent, [...element.classes]])
            .toEqual([Tag.Button, 'button', 'Copy', [TableClasses.Action]])
    })

    it('Should pass itself to the click handler', () => {
        const onClick = jest.fn()
        const element = button('Copy', onClick) as unknown as FakeElement

        element.click()

        expect(onClick)
            .toHaveBeenCalledWith(element)
    })
})