import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import PlotAxisLines from '@/render/plot/PlotAxisLines'
import { Layer } from '@/static/constants/Index'
import { PlotType } from '@/static/Enums'
import type { ThemePalette } from '@/Theme'
import { LIGHT_THEME } from '@/Theme'
import type PlotData from '@/types/data/PlotData'
import type PlotSeries from '@/types/PlotSeries'
import type RenderItemLine from '@/types/RenderItemLine'

import { buildItems, createPlot, createSeries } from './PlotTestData'
import { DARK_THEME } from './TestTheme'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

const getLines = (all: PlotSeries[], theme: ThemePalette = LIGHT_THEME, data: Partial<PlotData> = {}) => {
    const plot = createPlot(all, data)
    const lines = new PlotAxisLines(plot.layout, plot.seriesGroups, theme)
    const items = buildItems((builder: QueueItemsBuilder) => {
        lines.addItems(builder)
    })

    return { ...plot, items, lines: new Map(items.map(item => [item.key ?? '', item])) }
}

describe('Adding plot axis lines', () => {
    it('Should draw y axis at first value and grid at others', () => {
        const { layout, lines } = getLines([createSeries(PlotType.Line, [10, 40])])
        const { valueScale } = layout.vertical
        const [first, ...rest] = valueScale.values
        const y = valueScale.getCoordinate(first)

        expect((lines.get('axis-y')?.shape as RenderItemLine).absolute)
            .toEqual([{ x: layout.margin.left, y }, { x: 5000 - layout.margin.right, y }])
        expect(lines.get('axis-y')?.layer)
            .toBe(Layer.Data + 50)

        for (const value of rest) {
            const grid = lines.get(`grid-y-${ String(value) }`)

            expect((grid?.shape as RenderItemLine).absolute[0].y)
                .toBe(valueScale.getCoordinate(value))
            expect((grid?.shape as RenderItemLine).dash)
                .toEqual([1, 20])
            expect(grid?.axisValue)
                .toBe(value)
            expect(grid?.layer)
                .toBe(Layer.Base)
        }
    })

    it('Should use the theme colours for axis and grid lines', () => {
        const { lines } = getLines([createSeries(PlotType.Line, [10, 40])], DARK_THEME)
        const grid = [...lines].find(([key]) => key.startsWith('grid-y-'))

        expect(lines.get('axis-y')?.stroke)
            .toBe(DARK_THEME.line)
        expect(grid?.[1].stroke)
            .toBe(DARK_THEME.lineAxis)
    })

    it('Should draw vertical bar axis and grid across horizontal section', () => {
        const { layout, lines } = getLines([createSeries(PlotType.Bar, [10, 40])])
        const { band, valueScale } = layout.horizontal
        const x = valueScale.getCoordinate(valueScale.values[1])

        expect((lines.get(`grid-x-${ String(valueScale.values[1]) }`)?.shape as RenderItemLine).absolute)
            .toEqual([{ x, y: band.top }, { x, y: band.bottom }])
        expect(lines.get(`grid-x-${ String(valueScale.values[1]) }`)?.axisValue)
            .toBeNull()
        expect(lines.has('axis-x'))
            .toBe(true)
    })

    it('Should not draw y lines for horizontal chart', () => {
        const { items } = getLines([createSeries(PlotType.Bar, [10, 40])])

        expect(items.some(item => {
            const { key } = item

            return key?.startsWith('axis-y') === true || key?.startsWith('grid-y') === true
        }))
            .toBe(false)
    })

    it('Should not draw y lines when vertical series are disabled', () => {
        const { items } = getLines([
            createSeries(PlotType.Bar, [10, 40]),
            createSeries(PlotType.Line, [5, 15], { disabled: true }),
        ])

        expect(items.some(item => {
            const { key } = item

            return key?.startsWith('axis-y') === true || key?.startsWith('grid-y') === true
        }))
            .toBe(false)
    })

    it('Should not draw x lines when bars are disabled', () => {
        const { items } = getLines([
            createSeries(PlotType.Bar, [10, 40], { disabled: true }),
            createSeries(PlotType.Line, [5, 15]),
        ])

        expect(items.some(item => {
            const { key } = item

            return key?.startsWith('axis-x') === true || key?.startsWith('grid-x') === true
        }))
            .toBe(false)
    })

    it('Should draw axis line even without values', () => {
        const { lines } = getLines([])

        expect(lines.has('axis-y'))
            .toBe(true)
    })

    it('Should draw the y max grid line dashed above data', () => {
        const { lines } = getLines([createSeries(PlotType.Column, [400])], DARK_THEME, { yMax: 100 })
        const max = lines.get('grid-y-100')

        expect([(max?.shape as RenderItemLine).dash, max?.stroke, max?.layer])
            .toEqual([[6, 4], DARK_THEME.line, Layer.Data + 50])
    })

    it('Should draw the y max line of bar only plots on the horizontal axis', () => {
        const { lines } = getLines([createSeries(PlotType.Bar, [400])], LIGHT_THEME, { yMax: 100 })

        expect((lines.get('grid-x-100')?.shape as RenderItemLine).dash)
            .toEqual([6, 4])
    })
})