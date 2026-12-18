import type { CanvasFactory } from '@/helpers/CanvasFactory'
import type { ImageResources } from '@/helpers/Images'
import CanvasRenderingBackend from '@/render/canvas/CanvasRenderingBackend'
import Queue from '@/render/Queue'
import { TextBaseline } from '@/static/Enums'
import { LIGHT_THEME } from '@/Theme'
import CanvasWindow from '@/types/CanvasWindow'
import RenderItem from '@/types/RenderItem'
import RenderItemCells from '@/types/RenderItemCells'
import RenderItemImage from '@/types/RenderItemImage'
import RenderItemText from '@/types/RenderItemText'

const WINDOW = new CanvasWindow(1000, 1000)

const createContext = () => {
    const operations: unknown[][] = []
    const ctx = {
        canvas: { width: 1000, height: 1000 },
        globalAlpha: 1,
        imageSmoothingEnabled: true,
        font: '',
        direction: 'inherit',
        textAlign: 'start',
        textBaseline: 'alphabetic',
        lineWidth: 1,
        lineJoin: 'miter',
        fillStyle: '',
        strokeStyle: '',
        setTransform: jest.fn((...args: number[]) => operations.push(['transform', ...args])),
        clearRect: jest.fn((...args: number[]) => operations.push(['clear', ...args])),
        beginPath: jest.fn(),
        setLineDash: jest.fn(),
        fillText: jest.fn((...args: unknown[]) => operations.push(['text', ...args])),
        drawImage: jest.fn((...args: unknown[]) => operations.push(['image', ...args, ctx.globalAlpha])),
    }

    return { ctx, operations }
}

describe('Canvas rendering backend', () => {
    it('executes image and text items in ordered frames with transforms and opacity', () => {
        const { ctx, operations } = createContext()
        const canvas = { width: 1000, height: 1000, getContext: () => ctx } as unknown as HTMLCanvasElement
        const imageSource = { naturalWidth: 20, naturalHeight: 10 }
        const images = { getImage: jest.fn(() => imageSource) } as unknown as ImageResources
        const backend = new CanvasRenderingBackend(canvas, undefined, images)
        const queue = new Queue()
        const image = new RenderItemImage('map.png')
        const label = new RenderItemText('Map label')
        const imageItem = new RenderItem(image)
        const textItem = new RenderItem(label)

        image.box = { x: 1000, y: 2000, width: 500, height: 250 }
        imageItem.layer = 1
        imageItem.animation.alpha = .25
        label.absolute = { x: 3000, y: 4000 }
        label.baseline = TextBaseline.Middle
        textItem.layer = 2
        queue.ratio = 2
        queue.add([textItem, imageItem])

        const frame = queue.prepare({ now: 0, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME })

        backend.render(frame, false)

        expect(ctx.setTransform)
            .toHaveBeenCalledWith(2, 0, 0, 2, 0, 0)
        expect(ctx.drawImage)
            .toHaveBeenCalledWith(imageSource, 200, 400, 100, 50)
        expect(ctx.fillText)
            .toHaveBeenCalledWith('Map label', 600, 800)
        expect(operations.filter(([kind]) => kind === 'image' || kind === 'text').map(([kind]) => kind))
            .toEqual(['image', 'text'])
        expect(operations.find(([kind]) => kind === 'image')?.[6])
            .toBe(.25)
        expect(images.getImage)
            .toHaveBeenCalledWith('map.png', undefined)
    })

    it('releases caches idempotently and ignores rendering after destruction', () => {
        const { ctx } = createContext()
        const canvas = { width: 1000, height: 1000, getContext: () => ctx } as unknown as HTMLCanvasElement
        const backend = new CanvasRenderingBackend(canvas)
        const queue = new Queue()
        const frame = queue.prepare({ now: 0, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME })

        backend.destroy()
        backend.destroy()
        backend.render(frame, false)

        expect(ctx.setTransform)
            .not.toHaveBeenCalled()
    })

    it('releases removed item surfaces and disposes remaining surfaces on destruction', () => {
        const { ctx } = createContext()
        const canvas = { width: 1000, height: 1000, getContext: () => ctx } as unknown as HTMLCanvasElement
        const surfaces: HTMLCanvasElement[] = []
        const createCanvas: CanvasFactory = (width, height) => {
            const surfaceContext = {
                createImageData: (imageWidth: number, imageHeight: number) => ({
                    data: new Uint8ClampedArray(imageWidth * imageHeight * 4),
                }),
                putImageData: jest.fn(),
            }
            const surface = {
                width,
                height,
                getContext: () => surfaceContext,
            } as unknown as HTMLCanvasElement

            surfaces.push(surface)

            return surface
        }
        const backend = new CanvasRenderingBackend(canvas, createCanvas)
        const queue = new Queue()
        const shape = new RenderItemCells()
        const item = new RenderItem(shape)

        shape.box = { x: 10, y: 20, width: 30, height: 40 }
        shape.cells = {
            columns: 1,
            rows: 1,
            colors: Uint32Array.of(0xff0000ff),
            delays: Float32Array.of(0),
            labels: [],
            labelSize: 12,
        }
        queue.add([item])
        backend.render(queue.prepare({ now: 0, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME }), false)

        expect(surfaces).toHaveLength(1)

        queue.remove(new Set([item]))
        backend.render(queue.prepare({ now: 1, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME }), false)

        expect(surfaces[0].width)
            .toBe(0)
        expect(surfaces[0].height)
            .toBe(0)

        shape.cells = {
            columns: 1,
            rows: 1,
            colors: Uint32Array.of(0xff0000ff),
            delays: Float32Array.of(0),
            labels: [],
            labelSize: 12,
        }
        queue.add([item])
        backend.render(queue.prepare({ now: 2, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME }), false)
        backend.destroy()

        expect(surfaces[1].width)
            .toBe(0)
        expect(surfaces[1].height)
            .toBe(0)
    })
})