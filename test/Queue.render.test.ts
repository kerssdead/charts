import CanvasRenderingBackend from '@/render/canvas/CanvasRenderingBackend'
import Queue from '@/render/Queue'
import { ItemFlag as f } from '@/static/ItemFlag'
import { LIGHT_THEME } from '@/Theme'
import CanvasWindow from '@/types/CanvasWindow'
import RenderItem from '@/types/RenderItem'
import RenderItemRectangle from '@/types/RenderItemRectangle'

import RecordingBackend from './RecordingBackend'

const WINDOW = new CanvasWindow(100, 100)

const frame = (screen = WINDOW, now = 0) => ({ now, window: WINDOW, screen, theme: LIGHT_THEME })

const item = (key: string, layer: number) => {
    const result = new RenderItem(new RenderItemRectangle())

    result.key = key
    result.layer = layer

    return result
}

describe('Rendering queue', () => {
    it('passes items to the backend in layer order', () => {
        const queue = new Queue()
        const backend = new RecordingBackend()

        queue.add([item('top', 2), item('bottom', 0), item('middle', 1)])

        backend.render(queue.prepare(frame()), false)
        queue.completeFrame()

        expect(backend.frames[0].items.map(renderItem => renderItem.key))
            .toEqual(['bottom', 'middle', 'top'])
    })

    it('removes temporary items after the backend consumes the frame', () => {
        const queue = new Queue()
        const temp = item('temp', 0)
        const backend = new RecordingBackend()

        temp.set(f.Removable, true)
        queue.add([temp, item('kept', 0)])

        const prepared = queue.prepare(frame())
        backend.render(prepared, false)
        queue.completeFrame()

        expect(backend.frames[0].items.map(renderItem => renderItem.key))
            .toEqual(['temp', 'kept'])
        expect(queue.items.map(renderItem => renderItem.key))
            .toEqual(['kept'])
    })

    it('reports animation while an item initializes', () => {
        const queue = new Queue()
        const animated = item('animated', 0)

        animated.animation.initDuration = 100
        queue.add([animated])

        expect(queue.prepare(frame()).isAnimating)
            .toBe(true)
    })

    it('prepares fixed items against the screen window', () => {
        const queue = new Queue()
        const fixed = item('fixed', 0)
        const scrolled = item('scrolled', 1)
        const windows: CanvasWindow[] = []
        const screen = new CanvasWindow(200, 200)

        fixed.set(f.Fixed, true)

        for (const result of [fixed, scrolled]) {
            const prepare = result.prepare.bind(result)

            result.prepare = (window, currentScreen, now, theme) => {
                windows.push(window)

                return prepare(window, currentScreen, now, theme)
            }
        }

        queue.add([fixed, scrolled])
        queue.prepare(frame(screen))

        expect(windows)
            .toEqual([screen, WINDOW])
    })

    it('clears the target to transparency in the Canvas backend', () => {
        const ctx = {
            setTransform: jest.fn(),
            clearRect: jest.fn(),
            globalAlpha: 1,
        } as unknown as CanvasRenderingContext2D
        const canvas = { width: 100, height: 100, getContext: () => ctx } as unknown as HTMLCanvasElement
        const backend = new CanvasRenderingBackend(canvas)
        const queue = new Queue()

        backend.render(queue.prepare(frame()), false)

        expect(ctx.clearRect)
            .toHaveBeenCalledWith(0, 0, WINDOW.width, WINDOW.height)
    })
})