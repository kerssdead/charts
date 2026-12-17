import Queue from '@/render/Queue'
import CustomTooltip from '@/renderer/CustomTooltip'
import type Frame from '@/renderer/Frame'
import TooltipOverlay from '@/renderer/TooltipOverlay'
import type { ThemePalette } from '@/Theme'
import { LIGHT_THEME } from '@/Theme'
import CanvasWindow from '@/types/CanvasWindow'
import type ChartSettings from '@/types/ChartSettings'
import type ItemData from '@/types/ItemData'
import RenderItem from '@/types/RenderItem'
import RenderItemRectangle from '@/types/RenderItemRectangle'

import { DARK_THEME } from './TestTheme'

const WINDOW = new CanvasWindow(100, 100)

const overlay = () => {
    const result = new TooltipOverlay({} as HTMLCanvasElement)

    jest.spyOn(result.custom, 'show').mockImplementation()
    jest.spyOn(result.custom, 'setAppearProgress').mockImplementation()
    jest.spyOn(result.custom, 'hide').mockImplementation()

    return result
}

const item = (tooltipText: string | undefined) => {
    const shape = new RenderItemRectangle()

    shape.canvas = { x: 50, y: 50, width: 100, height: 100, radii: [0, 0, 0, 0] }

    const result = new RenderItem(shape)

    result.tooltipTemplate = tooltipText

    return result
}

const frame = (
    queue: Queue,
    mouse: { x: number, y: number } | null,
    context: unknown = null,
    theme: ThemePalette = LIGHT_THEME,
) => {
    return {
        queue,
        window: WINDOW,
        screen: WINDOW,
        mouse,
        context,
        now: 0,
        theme,
        isInstant: false,
    } as unknown as Frame
}

const frameAt = (queue: Queue, mouse: { x: number, y: number } | null, now: number) => {
    const result = frame(queue, mouse)

    result.now = now

    return result
}

describe('Applying tooltip settings', () => {
    it('Should enable and disable the tooltip', () => {
        const target = overlay()

        target.apply({ enableTooltip: true } as ChartSettings)

        expect(target.isEnabled)
            .toBe(true)

        target.apply({ enableTooltip: false } as ChartSettings)

        expect(target.isEnabled)
            .toBe(false)
    })
})

describe('Updating tooltip overlay', () => {
    it('Should clear the tooltip while a context menu is open', () => {
        const target = overlay()

        target.isEnabled = true

        expect(target.update(frame(new Queue({} as CanvasRenderingContext2D), null, {})))
            .toBe(false)
        expect(target.custom.hide)
            .toHaveBeenCalled()
    })

    it('Should clear the tooltip when disabled', () => {
        const target = overlay()

        expect(target.update(frame(new Queue({} as CanvasRenderingContext2D), null)))
            .toBe(false)
        expect(target.custom.hide)
            .toHaveBeenCalled()
    })

    it('Should hide the tooltip without a mouse', () => {
        const target = overlay()

        target.isEnabled = true

        expect(target.update(frame(new Queue({} as CanvasRenderingContext2D), null)))
            .toBe(false)
        expect(target.custom.hide)
            .toHaveBeenCalled()
    })

    it('Should show a built-in tooltip over the hovered item', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)

        queue.add([item('<b>Tip</b>')])

        const target = overlay()

        target.isEnabled = true

        target.update(frame(queue, { x: 75, y: 75 }))

        expect(target.custom.show)
            .toHaveBeenCalledWith(expect.stringContaining('&lt;b&gt;Tip&lt;/b&gt;'), { x: 75, y: 75 })
        expect(target.custom.setAppearProgress)
            .toHaveBeenCalled()
    })

    it('Should fade out at the pointer when it leaves the item', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)

        queue.add([item('<b>Tip</b>')])

        const target = overlay()

        target.isEnabled = true

        target.update(frameAt(queue, { x: 75, y: 75 }, 0))
        target.update(frameAt(queue, { x: 75, y: 75 }, 250))
        ;(target.custom.show as jest.Mock).mockClear()
        ;(target.custom.hide as jest.Mock).mockClear()

        expect(target.update(frameAt(queue, { x: 150, y: 150 }, 300)))
            .toBe(true)
        expect(target.custom.show)
            .toHaveBeenLastCalledWith(expect.stringContaining('Tip'), { x: 150, y: 150 })
        expect(target.custom.hide)
            .not.toHaveBeenCalled()

        expect(target.update(frameAt(queue, { x: 150, y: 150 }, 600)))
            .toBe(false)
        expect(target.custom.hide)
            .toHaveBeenCalled()
    })

    it('Should use the theme colours for the tooltip', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)

        queue.add([item('<b>Tip</b>')])

        const target = overlay()

        target.isEnabled = true
        target.update(frame(queue, { x: 75, y: 75 }, null, DARK_THEME))

        const html = (target.custom.show as jest.Mock).mock.calls[0][0] as string

        expect(html)
            .toContain(DARK_THEME.background)
        expect(html)
            .toContain(DARK_THEME.text)
    })

    it('Should reuse the scan for the same point and queue', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)

        queue.add([item('<b>Tip</b>')])

        const target = overlay()

        target.isEnabled = true

        const findTop = jest.spyOn(queue, 'findTooltip')

        target.update(frame(queue, { x: 75, y: 75 }))
        target.update(frame(queue, { x: 75, y: 75 }))

        expect(findTop)
            .toHaveBeenCalledTimes(1)
    })
})

describe('Resetting tooltip overlay', () => {
    it('Should clear the tooltip and drop the template', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)
        const target = overlay()

        target.template = () => '<b>x</b>'
        target.reset(queue)

        expect(target.template)
            .toBeNull()
        expect(target.custom.hide)
            .toHaveBeenCalled()
    })
})

class Template {
    reads = 0

    get innerHTML() {
        this.reads++

        return '<b>${ Name }</b>'
    }
}

let template: Template

const getShownHtml = (data: ItemData | null, tooltipText: string, templateId?: string, shapeData?: ItemData) => {
    const queue = new Queue({} as CanvasRenderingContext2D)
    const shape = new RenderItemRectangle()

    if (shapeData) {
        shape.dataAt = () => shapeData
    }

    shape.canvas = { x: 50, y: 50, width: 100, height: 100, radii: [0, 0, 0, 0] }

    const item = new RenderItem(shape)

    item.data = data
    item.tooltipTemplate = tooltipText
    queue.add([item])

    const target = overlay()

    target.isEnabled = true
    target.template = templateId ? CustomTooltip.fromTemplate(templateId) : null
    target.update(frame(queue, { x: 75, y: 75 }))

    return (target.custom.show as jest.Mock).mock.calls[0]?.[0]
}

describe('Showing custom tooltip', () => {
    beforeEach(() => {
        template = new Template()

        Object.assign(globalThis, {
            HTMLTemplateElement: Template,
            document: { getElementById: () => template },
        })
    })

    afterEach(() => {
        delete (globalThis as Record<string, unknown>).HTMLTemplateElement
        delete (globalThis as Record<string, unknown>).document
    })

    it('Should fill user template with item data', () => {
        expect(getShownHtml({ Name: 'First' }, 'Built-in', 'template'))
            .toBe('<b>First</b>')
    })

    it('Should fill user template with the data the shape has under the pointer', () => {
        expect(getShownHtml({ Name: 'Item' }, 'Built-in', 'template', { Name: 'Cell' }))
            .toBe('<b>Cell</b>')
    })

    it('Should show escaped built-in text without user template', () => {
        expect(getShownHtml({ Name: 'First' }, '<i>Built-in</i>'))
            .toContain('>&lt;i&gt;Built-in&lt;/i&gt;</div>')
    })

    it('Should show built-in text when item has no data', () => {
        expect(getShownHtml(null, 'Built-in', 'template'))
            .toContain('>Built-in</div>')
    })

    it('Should fill template once per data', () => {
        const fill = CustomTooltip.fromTemplate('template')
        const data = { Name: 'First' }

        fill?.(data)
        fill?.(data)

        expect(template.reads)
            .toBe(1)
        expect(fill?.({ Name: 'Second' }))
            .toBe('<b>Second</b>')
        expect(template.reads)
            .toBe(2)
    })
})