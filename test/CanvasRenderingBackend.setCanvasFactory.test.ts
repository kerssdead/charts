import type { CanvasFactory } from '@/helpers/CanvasFactory'
import CanvasRenderingBackend from '@/render/canvas/CanvasRenderingBackend'
import Queue from '@/render/Queue'
import { LIGHT_THEME } from '@/Theme'
import CanvasWindow from '@/types/CanvasWindow'
import RenderItem from '@/types/RenderItem'
import RenderItemRectangle from '@/types/RenderItemRectangle'

const WINDOW = new CanvasWindow(20, 20)

const factory = (): CanvasFactory => jest.fn(() => ({
    width: 0,
    height: 0,
    getContext: () => ({
        setTransform: jest.fn(),
        clearRect: jest.fn(),
        beginPath: jest.fn(),
        setLineDash: jest.fn(),
        globalAlpha: 1,
    }),
}) as unknown as HTMLCanvasElement)

describe('Canvas backend canvas factory', () => {
    it('reuses the current factory and releases physical layers when it changes', () => {
        const firstFactory = factory()
        const secondFactory = factory()
        const context = {
            canvas: { width: 20, height: 20 },
            setTransform: jest.fn(),
            clearRect: jest.fn(),
            drawImage: jest.fn(),
            beginPath: jest.fn(),
            setLineDash: jest.fn(),
            globalAlpha: 1,
        }
        const canvas = { width: 20, height: 20, getContext: () => context } as unknown as HTMLCanvasElement
        const backend = new CanvasRenderingBackend(canvas, firstFactory)
        const queue = new Queue()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)

        shape.render = jest.fn()
        queue.add([item])
        backend.render(queue.prepare({ now: 0, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME }), true)
        backend.setCanvasFactory(firstFactory)

        expect(firstFactory).toHaveBeenCalledTimes(1)

        backend.setCanvasFactory(secondFactory)
        backend.render(queue.prepare({ now: 1, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME }), true)

        expect(secondFactory).toHaveBeenCalledTimes(1)
        expect(firstFactory.mock.results[0].value.height)
            .toBe(0)
    })
})