import { normalize } from '@/charts/Settings'
import ViewState from '@/charts/ViewState'
import Legend from '@/legend/Legend'
import Queue from '@/render/Queue'
import type Frame from '@/renderer/Frame'
import { Layer } from '@/static/constants/Index'
import { ChartType, LegendPlace } from '@/static/Enums'
import type { ThemePalette } from '@/Theme'
import { LIGHT_THEME } from '@/Theme'
import type ChartOptions from '@/types/ChartOptions'
import RenderItemText from '@/types/RenderItemText'

import { DARK_THEME } from './TestTheme'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string) => text.length * 10,
}))

globalThis.DOMRect = class {
    constructor(public x = 0, public y = 0, public width = 0, public height = 0) {
    }
} as unknown as typeof DOMRect

const createSettings = (legendPlace: LegendPlace) => {
    return normalize({
        type: ChartType.Pie,
        legendPlace,
        enableLegend: true,
        disableInteractions: false,
        data: {
            values: [
                { id: 'a', label: 'A', value: 1, color: '#ff0000' },
                { id: 'b', label: 'B', value: 2, color: '#00ff00' },
            ],
        },
    } as unknown as ChartOptions)
}

const create = (legendPlace: LegendPlace = LegendPlace.Bottom, onChange?: () => void) => {
    const settings = createSettings(legendPlace)
    const viewState = new ViewState()

    viewState.apply(settings)

    const legend = new Legend(settings, viewState, onChange)

    legend.resize(400, 400)

    return legend
}

const update = (
    legend: Legend,
    queue: Queue,
    mouse: { x: number; y: number } | null = null,
    theme: ThemePalette = LIGHT_THEME,
) => {
    return legend.update({ queue, mouse, now: 0, theme, isInstant: false } as unknown as Frame)
}

describe('Updating legend', () => {
    it('Should keep the reset label inside a tiny canvas for fuzzer case -1537046865', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)
        const target = create(LegendPlace.Right)

        target.resize(2, 375)
        update(target, queue)

        expect(queue.items.some(item => item.shape instanceof RenderItemText && item.shape.value === 'Reset'))
            .toBe(false)
    })

    it('Should keep the reset label inside the canvas for fuzzer case -1537046865', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)
        const target = create(LegendPlace.Right)

        target.resize(400, 375, 418)
        update(target, queue)

        const reset = queue.items.find(item => item.shape instanceof RenderItemText && item.shape.value === 'Reset')

        expect(reset)
            .toBeDefined()
        const label = reset?.shape as RenderItemText
        const y = label.absolute.y / 5000 * 375 + label.fontSize * .3

        expect(y)
            .toBeLessThanOrEqual(375)

        target.resize(400, 10)
        update(target, queue)

        expect(queue.items.some(item => item.shape instanceof RenderItemText && item.shape.value === 'Reset'))
            .toBe(false)
    })

    it('Should build legend items after resizing', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)
        const legend = create()

        update(legend, queue)

        expect(queue.items.length)
            .toBeGreaterThan(0)
        expect(legend.isMoving)
            .toBe(false)
    })

    it('Should use the theme canvas colour for the legend background', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)
        const legend = create()

        update(legend, queue, null, DARK_THEME)

        const background = queue.items.find(item => item.layer === (Layer.Legend as number))

        expect(background?.color)
            .toBe(DARK_THEME.canvasBackground)
    })

    it('Should clear the legend when it has no area', () => {
        const settings = normalize({
            type: ChartType.Pie,
            legendPlace: LegendPlace.Bottom,
            enableLegend: true,
            data: { values: [{ id: 'a', label: 'A', value: 1, color: '#ff0000' }] },
        } as unknown as ChartOptions)
        const viewState = new ViewState()

        viewState.apply(settings)

        const legend = new Legend(settings, viewState)
        const queue = new Queue({} as CanvasRenderingContext2D)

        expect(update(legend, queue))
            .toBe(false)
        expect(queue.items)
            .toEqual([])
    })

    it('Should reserve the legend size when it is moving', () => {
        const legend = create()
        const queue = new Queue({} as CanvasRenderingContext2D)

        update(legend, queue)
        legend.applySettings(createSettings(LegendPlace.Bottom))

        expect(legend.isMoving)
            .toBe(true)
    })

    it('Should update backgrounds without rebuilding when the hover changes', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)
        const legend = create()
        const frame = (mouse: { x: number; y: number } | null, now: number) => {
            return { queue, mouse, now, theme: LIGHT_THEME, isInstant: true } as unknown as Frame
        }
        const colors = () => queue.items.map(item => item.color)

        legend.update(frame(null, 0))
        legend.update(frame(null, 10000))

        const items = queue.items
        const before = colors()

        legend.update(frame({ x: 170, y: 385 }, 10001))

        expect(queue.items)
            .toEqual(items)
        expect(colors())
            .not.toEqual(before)
    })

    it('Should keep leaving entries while moving between settings', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)
        const legend = create()

        update(legend, queue)

        const next = normalize({
            type: ChartType.Pie,
            legendPlace: LegendPlace.Bottom,
            enableLegend: true,
            disableInteractions: false,
            data: { values: [{ id: 'a', label: 'A', value: 1, color: '#ff0000' }] },
        } as unknown as ChartOptions)

        legend.applySettings(next)

        const isMoving = update(legend, queue)

        expect(isMoving)
            .toBe(true)
        expect(legend.isMoving)
            .toBe(true)
    })
})

describe('Interacting with legend', () => {
    const clickAll = (queue: Queue) => {
        for (const item of queue.items) {
            item.onClick?.()
        }
    }

    it('Should report the change when an entry is toggled', () => {
        const onChange = jest.fn()
        const queue = new Queue({} as CanvasRenderingContext2D)
        const legend = create(LegendPlace.Bottom, onChange)

        update(legend, queue)

        clickAll(queue)

        expect(onChange)
            .toHaveBeenCalled()
    })

    it('Should report the change when the reset button is clicked', () => {
        const onChange = jest.fn()
        const queue = new Queue({} as CanvasRenderingContext2D)
        const legend = create(LegendPlace.Bottom, onChange)

        update(legend, queue)
        clickAll(queue)

        expect(onChange)
            .toHaveBeenCalled()
    })
})

describe('Destroying legend', () => {
    it('Should drop all legend state', () => {
        const queue = new Queue({} as CanvasRenderingContext2D)
        const legend = create()

        update(legend, queue)
        legend.destroy(queue)

        expect(queue.items)
            .toEqual([])
        expect(legend.isMoving)
            .toBe(false)
    })
})