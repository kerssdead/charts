import Queue from '@/render/Queue'
import { ItemFlag as f } from '@/static/ItemFlag'
import { LIGHT_THEME } from '@/Theme'
import CanvasWindow from '@/types/CanvasWindow'
import Panel from '@/types/Panel'
import RenderItem from '@/types/RenderItem'
import RenderItemRectangle from '@/types/RenderItemRectangle'
import RenderItemText from '@/types/RenderItemText'

import RecordingBackend from './RecordingBackend'

const WINDOW = new CanvasWindow(100, 100)

describe('Rendering backend contract', () => {
    it('passes ordered prepared items without creating drawing-command copies', () => {
        const queue = new Queue()
        const bottomShape = new RenderItemRectangle()
        const bottom = new RenderItem(bottomShape)
        const top = new RenderItem(new RenderItemText('caption'))
        const backend = new RecordingBackend()

        bottom.key = 'bottom'
        bottom.layer = 0
        bottom.shape.absolute = { x: 10, y: 20, width: 30, height: 40 }
        top.key = 'top'
        top.layer = 2
        top.shape.absolute = { x: 50, y: 60 }

        queue.add([top, bottom])

        const frame = queue.prepare({ now: 0, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME })
        const shapeReference = frame.items[0].shape
        const prepared = bottomShape.canvas
        const preparedGeometry = { ...prepared, radii: [...prepared.radii] }

        backend.render(frame, false)
        queue.completeFrame()

        expect(frame.items[0]).toBe(bottom)
        expect(frame.items[0].shape).toBe(shapeReference)
        expect(backend.frames[0].items.map(item => item.key)).toEqual(['bottom', 'top'])
        expect(backend.frames[0].items[0].geometry).toEqual(preparedGeometry)
        expect(backend.frames[0].items[1].text).toBe('caption')
    })

    it('captures stable values across subsequent animation and queue updates', () => {
        const queue = new Queue()
        const shape = new RenderItemRectangle()
        const item = new RenderItem(shape)
        const backend = new RecordingBackend()

        shape.absolute = { x: 5, y: 10, width: 15, height: 20 }
        queue.add([item])

        backend.render(queue.prepare({ now: 0, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME }), false)
        const recorded = backend.frames[0].items[0]
        const firstGeometry = structuredClone(recorded.geometry)

        shape.absolute.x = 40
        queue.prepare({ now: 16, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME })

        expect(recorded.geometry).toEqual(firstGeometry)
    })

    it('includes clipping and opacity state after item preparation', () => {
        const queue = new Queue()
        const item = new RenderItem(new RenderItemRectangle())
        const backend = new RecordingBackend()
        const panel = new Panel(0, { x: 0, y: 0, width: 1, height: 1 })

        item.shape.absolute = { x: -100, y: 5, width: 1000, height: 20 }
        panel.scroll = { top: 0, height: 100 }
        panel.baseHeight = 50
        panel.clip = { x: 0, y: 0, width: 80, height: 80 }
        Object.assign(panel, { window: new CanvasWindow(100, 100) })
        item.panel = panel
        item.set(f.Scrollable, true)
        item.color = '#123456'
        item.animation.startInit(100, false)
        queue.add([item])

        queue.prepare({ now: 0, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME })
        const frame = queue.prepare({ now: 30, window: WINDOW, screen: WINDOW, theme: LIGHT_THEME })
        backend.render(frame, false)

        expect(backend.frames[0].items[0]).toMatchObject({
            fill: '#123456',
            stroke: '#123456',
            isRenderable: true,
        })
        expect(backend.frames[0].items[0].visibility).toBeGreaterThan(0)
        expect(backend.frames[0].items[0].visibility).toBeLessThan(1)
        expect(backend.frames[0].items[0].clip)
            .toEqual(panel.clip)
    })
})