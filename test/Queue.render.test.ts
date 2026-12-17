import Queue from '@/render/Queue'
import { ItemFlag as f } from '@/static/ItemFlag'
import { LIGHT_THEME } from '@/Theme'
import CanvasWindow from '@/types/CanvasWindow'
import RenderItem from '@/types/RenderItem'
import RenderItemRectangle from '@/types/RenderItemRectangle'

import { DARK_THEME } from './TestTheme'

const WINDOW = new CanvasWindow(100, 100)

const context = () => ({
    setTransform: jest.fn(),
    clearRect: jest.fn(),
    fillRect: jest.fn(),
}) as unknown as CanvasRenderingContext2D

function item(key: string, layer: number, rendered: string[]) {
    const result = new RenderItem(new RenderItemRectangle())

    result.key = key
    result.layer = layer
    result.render = () => {
        rendered.push(key)
    }

    return result
}

describe('Rendering queue', () => {
    it('Should render items in layer order', () => {
        const rendered: string[] = []
        const queue = new Queue(context())

        queue.add([item('top', 2, rendered), item('bottom', 0, rendered), item('middle', 1, rendered)])

        queue.render({ now: 0, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME })

        expect(rendered)
            .toEqual(['bottom', 'middle', 'top'])
    })

    it('Should remove temp items after render', () => {
        const rendered: string[] = []
        const queue = new Queue(context())
        const temp = item('temp', 0, rendered)

        temp.set(f.Removable, true)

        queue.add([temp, item('kept', 0, rendered)])
        queue.render({ now: 0, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME })

        expect(queue.items.map(i => i.key))
            .toEqual(['kept'])
    })

    it('Should clear the canvas to transparency', () => {
        const ctx = {
            setTransform: jest.fn(),
            clearRect: jest.fn(),
            fillRect: jest.fn(),
            fillStyle: '',
        } as unknown as CanvasRenderingContext2D
        const queue = new Queue(ctx)

        queue.render({ now: 0, window: WINDOW, screen: WINDOW, theme: DARK_THEME })

        expect(ctx.clearRect)
            .toHaveBeenCalledWith(0, 0, WINDOW.width, WINDOW.height)
        expect(ctx.fillRect)
            .not.toHaveBeenCalled()
    })

    it('Should report animation of initializing items', () => {
        const queue = new Queue(context())
        const animated = item('animated', 0, [])

        animated.animation.initDuration = 100

        queue.add([animated])

        expect(queue.render({ now: 0, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME }))
            .toBe(true)
    })

    it('Should render fixed items in the screen window', () => {
        const queue = new Queue(context())
        const fixed = new RenderItem(new RenderItemRectangle())
        const scrolled = new RenderItem(new RenderItemRectangle())
        const windows: CanvasWindow[] = []
        const screen = new CanvasWindow(200, 200)

        fixed.set(f.Fixed, true)

        for (const result of [fixed, scrolled]) {
            result.render = (_ctx, frame) => {
                windows.push(frame.window)
            }
        }

        queue.add([fixed, scrolled])
        queue.render({ now: 0, window: WINDOW, screen, theme: LIGHT_THEME })

        expect(windows)
            .toEqual([screen, WINDOW])
    })
})