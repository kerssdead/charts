import Queue from '@/render/Queue'
import type Frame from '@/renderer/Frame'
import MenuButton from '@/renderer/MenuButton'
import type { ThemePalette } from '@/Theme'
import { LIGHT_THEME } from '@/Theme'

import { DARK_THEME } from './TestTheme'

globalThis.DOMRect = class {
    constructor(public x = 0, public y = 0, public width = 0, public height = 0) {
    }
} as unknown as typeof DOMRect

const context = () => ({}) as CanvasRenderingContext2D

const create = (width: number, height: number, top: number) => {
    const button = new MenuButton()
    const queue = new Queue(context())

    button.onClick = jest.fn()
    button.resize(width, height, top)

    return { button, queue }
}

const update = (
    button: MenuButton,
    queue: Queue,
    mouse: { x: number, y: number } | null,
    theme: ThemePalette = LIGHT_THEME,
) => {
    return button.update({ queue, mouse, now: 0, theme, isInstant: false } as unknown as Frame)
}

describe('Updating menu button', () => {
    it('Should not show anything before resizing', () => {
        const button = new MenuButton()
        const queue = new Queue(context())

        expect(update(button, queue, null))
            .toBe(false)
        expect(queue.items)
            .toEqual([])
    })

    it('Should build the button items after resizing', () => {
        const { button, queue } = create(200, 100, 10)

        update(button, queue, { x: 200, y: 10 })

        expect(queue.items.length)
            .toBe(2)
    })

    it('Should use the theme text colour for the button', () => {
        const { button, queue } = create(200, 100, 10)

        update(button, queue, { x: 200, y: 10 }, DARK_THEME)

        expect(queue.items.some(item => item.color === DARK_THEME.text))
            .toBe(true)
    })

    it('Should keep the button items when nothing changes', () => {
        const { button, queue } = create(200, 100, 10)

        update(button, queue, { x: 200, y: 10 })
        update(button, queue, { x: 200, y: 10 })

        expect(queue.items.length)
            .toBe(2)
    })

    it('Should trigger the click handler', () => {
        const { button, queue } = create(200, 100, 10)

        update(button, queue, { x: 200, y: 10 })

        const rect = queue.items[0]

        rect.onClick?.()

        expect(button.onClick)
            .toHaveBeenCalledTimes(1)
    })

    it('Should clear the button when it has no size', () => {
        const { button, queue } = create(200, 100, 10)

        update(button, queue, { x: 200, y: 10 })

        button.resize(0, 0, 10)
        update(button, queue, null)

        expect(queue.items)
            .toEqual([])
    })

    it('Should hide the button when the canvas is shorter than it', () => {
        const { button, queue } = create(200, 2, 0)

        update(button, queue, null)

        expect(queue.items.length)
            .toBe(0)
    })

    it('Should hide the button when the canvas is narrower than it', () => {
        const { button, queue } = create(2, 100, 10)

        update(button, queue, null)

        expect(queue.items.length)
            .toBe(0)
    })
})