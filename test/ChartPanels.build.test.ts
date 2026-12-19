import ViewState from '@/charts/ViewState'
import noop from '@/helpers/Noop'
import Queue from '@/render/Queue'
import ChartPanels from '@/renderer/ChartPanels'
import Layout from '@/renderer/Layout'
import { Layer } from '@/static/constants/Index'
import { ChartType, PlotType } from '@/static/Enums'
import { ItemFlag as f } from '@/static/ItemFlag'
import { LIGHT_THEME } from '@/Theme'
import type ChartSettings from '@/types/ChartSettings'
import type RenderItemText from '@/types/RenderItemText'
import Sector from '@/types/Sector'
import TreeBarRow from '@/types/TreeBarRow'

import { createSeries } from './PlotTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

function buildPanels(settings: Partial<ChartSettings>) {
    const layout = new Layout()

    layout.width = 600
    layout.height = 300
    layout.update({ title: undefined })

    const panels = new ChartPanels(new Queue(), layout)

    const chartSettings = { valuePostfix: undefined, ...settings } as ChartSettings
    const viewState = new ViewState()

    viewState.apply(chartSettings)
    panels.build({
        settings: chartSettings,
        viewState,
        isInitialized: true,
        onChange: () => {
            noop()
        },
        theme: LIGHT_THEME,
    })

    return panels.list
}

function buildQueue(settings: Partial<ChartSettings>, isInitialized: boolean, onChange: () => void = () => {
    noop()
}) {
    const layout = new Layout()

    layout.width = 600
    layout.height = 300
    layout.update({ title: undefined })

    const queue = new Queue()
    const chartSettings = {
        valuePostfix: undefined,
        charts: [{ type: ChartType.Pie, data: { values: [new Sector({ id: 'a', value: 1, color: '#ff0000' })] } }],
        ...settings,
    } as ChartSettings
    const viewState = new ViewState()

    viewState.apply(chartSettings)
    new ChartPanels(queue, layout).build({
        settings: chartSettings,
        viewState,
        isInitialized,
        onChange,
        theme: LIGHT_THEME,
    })

    return queue
}

describe('Building chart panels', () => {
    it('Should give panel the value axis of its chart', () => {
        const [plot, pie] = buildPanels({
            columns: 2,
            charts: [
                { type: ChartType.Plot, data: { values: [createSeries(PlotType.Line, [0, 100])] } },
                { type: ChartType.Pie, data: { values: [new Sector({ id: 'a', value: 1, color: '#ff0000' })] } },
            ],
        })

        expect([plot.valueAxis?.getAxisValue(plot.valueAxis.getAxisY(37)), pie.valueAxis])
            .toEqual([expect.closeTo(37), null])
    })

    it('Should add a scrollbar for a tree bar chart', () => {
        const layout = new Layout()

        layout.width = 600
        layout.height = 300
        layout.update({ title: undefined })

        const queue = new Queue()
        const panels = new ChartPanels(queue, layout)

        const chartSettings = {
            charts: [{
                type: ChartType.TreeBar,
                data: {
                    values: [new TreeBarRow({
                        id: 'a',
                        label: 'A',
                        value: 1,
                        parts: [new Sector({ id: 'p', value: 1, color: '#ff0000' })],
                    })],
                },
            }],
        } as unknown as ChartSettings

        const viewState = new ViewState()

        viewState.apply(chartSettings)
        panels.build({
            settings: chartSettings,
            viewState,
            isInitialized: true,
            onChange: () => {
                noop()
            },
            theme: LIGHT_THEME,
        })

        const scrollbar = queue.items.find(item => item.layer === (Layer.Scrollbar as number))

        expect(scrollbar)
            .toBeDefined()
        expect(scrollbar?.is(f.Fixed))
            .toBe(true)
    })

    it('Should pass the owned scroll viewport into TreeBar virtualization', () => {
        const layout = new Layout()

        layout.width = 600
        layout.height = 300
        layout.update({ title: undefined })

        const queue = new Queue()
        const panels = new ChartPanels(queue, layout)
        const values = Array.from({ length: 50 }, (_, index) => new TreeBarRow({
            id: `row-${ String(index) }`,
            label: `row-${ String(index) }`,
            parts: [new Sector({ id: `part-${ String(index) }`, value: 1, color: '#ff0000' })],
        }))
        const chartSettings = {
            valuePostfix: undefined,
            charts: [{ type: ChartType.TreeBar, data: { values } }],
        } as unknown as ChartSettings
        const viewState = new ViewState()
        const request = {
            settings: chartSettings,
            viewState,
            isInitialized: true,
            onChange: () => {
                noop()
            },
            theme: LIGHT_THEME,
        }

        viewState.apply(chartSettings)
        panels.build(request)
        panels.list[0].scrollTo(500)
        queue.clear()
        panels.build(request)

        expect(queue.items.find(item => item.key?.endsWith('-label-0'))?.key)
            .toBe('tree-bar-row-row-14-label-0')
    })

    it('Should build an empty panel for an unknown chart', () => {
        const panels = buildPanels({
            charts: [{ type: 'Unknown' as unknown as ChartType, data: { values: [] } }],
        })

        expect(panels)
            .toHaveLength(1)
    })

    it('Should show the empty state for a chart without values', () => {
        const layout = new Layout()

        layout.width = 600
        layout.height = 300
        layout.update({ title: undefined })

        const queue = new Queue()
        const panels = new ChartPanels(queue, layout)

        const chartSettings = {
            charts: [{ type: ChartType.Plot, data: { values: [createSeries(PlotType.Line, [])] } }],
        } as unknown as ChartSettings

        const viewState = new ViewState()

        viewState.apply(chartSettings)
        panels.build({
            settings: chartSettings,
            viewState,
            isInitialized: true,
            onChange: () => {
                noop()
            },
            theme: LIGHT_THEME,
        })

        const empty = queue.items.find(item => item.key === 'empty')

        expect(empty)
            .toBeDefined()
    })

    it.each([1, 2])('Should hide empty state text when a tree bar panel is only %ipx wide', width => {
        const layout = new Layout()

        layout.width = width
        layout.height = 1
        layout.update({ title: undefined })

        const queue = new Queue()
        const panels = new ChartPanels(queue, layout)
        const chartSettings = {
            charts: [{ type: ChartType.TreeBar, data: { values: [] } }],
        } as unknown as ChartSettings
        const viewState = new ViewState()

        viewState.apply(chartSettings)
        panels.build({
            settings: chartSettings,
            viewState,
            isInitialized: true,
            onChange: () => {
                noop()
            },
            theme: LIGHT_THEME,
        })

        const empty = queue.items.find(item => item.key === 'empty')?.shape as RenderItemText

        expect(empty.value)
            .toBe('')
    })

    it('Should omit titles and empty states in zero-height panels', () => {
        const layout = new Layout()

        layout.width = 120
        layout.height = 80
        layout.update({ title: undefined })

        const queue = new Queue()
        const panels = new ChartPanels(queue, layout)
        const chartSettings = {
            columns: 4,
            charts: [
                { type: ChartType.Pie, title: 'Chart 0', data: { values: [new Sector({ id: 'p', value: 1, color: '#ff0000' })] } },
                { type: ChartType.Gauge, title: 'Chart 1', data: { values: [new Sector({ id: 'g', value: 1, color: '#ff0000' })] } },
                { type: ChartType.TreeMap, title: 'Chart 2', data: { values: [{ label: 'Item 0', value: 0 }] } },
                { type: ChartType.SegmentedBar, title: 'Chart 3', data: { values: [], stops: [] } },
                { type: ChartType.TreeBar, title: 'Chart 4', data: { values: [] } },
            ],
        } as unknown as ChartSettings
        const viewState = new ViewState()

        viewState.apply(chartSettings)
        panels.build({
            settings: chartSettings,
            viewState,
            isInitialized: true,
            onChange: () => {
                noop()
            },
            theme: LIGHT_THEME,
        })

        const title = queue.items.find(item => item.key === '2-panel-title')
        const panel = panels.list[2]

        expect(title)
            .toBeUndefined()
        expect(queue.items.find(item => item.key === '2-empty'))
            .toBeUndefined()
        expect(panel.window.height)
            .toBe(0)
    })

    it('Should not animate the first appearance in static mode', () => {
        const queue = buildQueue({ staticMode: true }, false)

        expect(queue.items.some(item => item.isInitializing))
            .toBe(false)
    })

    it('Should animate the first appearance of items', () => {
        const queue = buildQueue({}, false)

        expect(queue.items.some(item => item.isInitializing))
            .toBe(true)
    })

    it('Should let the chart process request a rebuild', () => {
        const onChange = jest.fn()
        const queue = buildQueue({}, true, onChange)

        queue.items.find(item => item.key === 'sector-a')?.onClick?.()

        expect(onChange)
            .toHaveBeenCalled()
    })
})