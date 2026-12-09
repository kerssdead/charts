import Layout from '@/renderer/Layout'
import MenuButton from '@/renderer/MenuButton'
import Panel from '@/types/Panel'
import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import RenderItemText from '@/types/RenderItemText'

jest.mock('@/helpers/Text', () => ({ stringWidth: (text: string, font: number = 14) => text.length * font / 2 }))

function getTitle(title: string, width: number, menuLeft?: number) {
    const layout = new Layout()

    layout.width = width
    layout.height = 300

    const menu = menuLeft === undefined
        ? undefined
        : { resize: () => {}, bounds: { left: menuLeft } } as unknown as MenuButton

    layout.update({ title, menu })

    const result = { text: '', font: 0 }

    const items = new Proxy({}, {
        get: (_, name) => (value: string | number) => {
            if (name === 'text')
                result.text = value as string

            if (name === 'size')
                result.font = value as number

            return items
        }
    }) as QueueItemsBuilder

    layout.getTitle()(items)

    return result
}

describe('Getting chart title', () => {
    it('Should keep short title with default font', () => {
        expect(getTitle('Title', 800, 764))
            .toEqual({ text: 'Title', font: 20 })
    })

    it('Should shrink font to fit title', () => {
        expect(getTitle('A'.repeat(80), 800, 764))
            .toEqual({ text: 'A'.repeat(80), font: 18.2 })
    })

    it('Should truncate title with min font when it does not fit', () => {
        const { text, font } = getTitle('A'.repeat(200), 800, 764)

        expect(font)
            .toBe(14)
        expect(text)
            .toBe('A'.repeat(103) + '…')
    })

    it('Should keep title away from menu button on both sides', () => {
        expect(getTitle('A'.repeat(40), 300, 264).text)
            .toBe('A'.repeat(31) + '…')
    })

    it('Should use title padding when menu is disabled', () => {
        expect(getTitle('A'.repeat(40), 300).text)
            .toBe('A'.repeat(38) + '…')
    })
})

describe('Getting panel title', () => {
    const built = (action: (items: QueueItemsBuilder) => void) => {
        const items = new QueueItemsBuilder()

        action(items)

        return items.build()
    }

    it('Should build a fixed panel title item with key', () => {
        const layout = new Layout()

        layout.width = 800
        layout.height = 300

        const [item] = built(layout.getPanelTitle('Panel', { x: 1, y: 1 }) as (items: QueueItemsBuilder) => void)

        expect(item.key)
            .toBe('panel-title')
    })

    it('Should omit panel title ellipsis when canvas is narrower than the glyph', () => {
        const layout = new Layout()
        const items = new QueueItemsBuilder()

        layout.getPanelTitle('Chart 0', { x: 2500, y: 2500 })(items)

        const [item] = items.build()

        expect((item.shape as RenderItemText).value)
            .toBe('')
    })

    it('Should hide a panel title when it overlaps the menu button', () => {
        const layout = new Layout()
        const menu = { resize: () => {}, bounds: { left: 164, right: 192, top: 8, bottom: 32 } } as unknown as MenuButton

        layout.width = 200
        layout.height = 600
        layout.update({ title: undefined, menu })

        const panel = { window: { x: 106, y: 48, width: 100 } } as unknown as Panel
        const items = new QueueItemsBuilder()

        layout.getPanelTitle('Chart 2', { x: 50, y: 50 }, panel)(items)

        expect((items.build()[0].shape as RenderItemText).value)
            .toBe('')
    })

    it('Should not build a panel title without a title', () => {
        const layout = new Layout()

        expect(layout.getPanelTitle(undefined, { x: 1, y: 1 }))
            .toBe(QueueItemsBuilder.empty)
    })
})

describe('Getting empty state title', () => {
    it('Should build an empty state item with key', () => {
        const layout = new Layout()
        const items = new QueueItemsBuilder()

        layout.getEmpty()(items)

        const [item] = items.build()

        expect(item.key)
            .toBe('empty')
    })
})

describe('Resetting layout window', () => {
    it('Should have no area before sizing', () => {
        expect(new Layout().hasArea)
            .toBe(false)
    })

    it('Should reset the window to the layout size', () => {
        const layout = new Layout()

        layout.width = 800
        layout.height = 300
        layout.reset()

        expect([layout.window.width, layout.window.height])
            .toEqual([800, 300])
        expect(layout.hasArea)
            .toBe(true)
    })
})
