import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { getRenderItemText } from '@/helpers/RenderItemShapes'
import { stringWidth } from '@/helpers/Text'
import TextContext from '@/helpers/TextContext'
import Units from '@/helpers/Units'
import PlotAxisLabels from '@/render/plot/PlotAxisLabels'
import PlotLayout from '@/render/plot/PlotLayout'
import { COORDS_MAX_X } from '@/static/constants/Index'
import { PlotAxisType, PlotScaleType, PlotType, TextAlignment } from '@/static/Enums'
import type PlotData from '@/types/data/PlotData'
import type PlotSeries from '@/types/PlotSeries'

import { buildItems, createPlot, createSeries, UNITS } from './PlotTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: jest.fn((text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2),
}))

const getLabels = (
    all: PlotSeries[],
    data: Partial<PlotData> = {},
    units = UNITS,
    prepare?: (layout: PlotLayout) => void,
) => {
    const plot = createPlot(all, data)
    const layout = units === UNITS ? plot.layout : new PlotLayout(plot.data, units, plot.seriesGroups)
    prepare?.(layout)
    const labels = new PlotAxisLabels(plot.data, units, layout, plot.seriesGroups)
    const items = buildItems((builder: QueueItemsBuilder) => {
        labels.addItems(builder)
    })

    return { ...plot, layout, items, texts: new Map(items.map(item => [item.key ?? '', getRenderItemText(item.shape)])) }
}

const keysOf = (items: { key: string | null }[], prefix: string) => {
    return items.map(item => item.key ?? '').filter(key => key.startsWith(prefix))
}

describe('Adding plot axis labels', () => {
    it('Should reuse category label width for the same chart data and text context', () => {
        const plot = createPlot([createSeries(PlotType.Line, Array<number>(400).fill(1))])
        const buildLabels = (layout: PlotLayout) => {
            const labels = new PlotAxisLabels(plot.data, UNITS, layout, plot.seriesGroups)

            return buildItems((builder: QueueItemsBuilder) => {
                labels.addItems(builder)
            })
        }

        jest.mocked(stringWidth).mockClear()

        const firstItems = buildLabels(plot.layout)
        const firstCallCount = jest.mocked(stringWidth).mock.calls.length
        const nextLayout = new PlotLayout(plot.data, UNITS, plot.seriesGroups, plot.layout.textContext)
        const nextItems = buildLabels(nextLayout)
        const nextCallCount = jest.mocked(stringWidth).mock.calls.length - firstCallCount

        expect(keysOf(nextItems, 'x-category-'))
            .toEqual(keysOf(firstItems, 'x-category-'))
        expect(nextCallCount)
            .toBeLessThan(firstCallCount)

        const nextTextContext = new TextContext('en-US', undefined, undefined, {
            measure: text => text.length / 2,
        })
        const nextFontLayout = new PlotLayout(plot.data, UNITS, plot.seriesGroups, nextTextContext)

        jest.mocked(stringWidth).mockClear()
        buildLabels(nextFontLayout)

        expect(jest.mocked(stringWidth).mock.calls.length)
            .toBeGreaterThan(400)
    })

    it('Should put y value labels left of plot at their values', () => {
        const { layout, items, texts } = getLabels([createSeries(PlotType.Line, [10, 40])])
        const { valueScale } = layout.vertical

        for (const value of valueScale.values) {
            const label = texts.get(`y-label-${ String(value) }`)

            expect(label?.absolute)
                .toEqual({ x: layout.margin.left - 8, y: valueScale.getCoordinate(value) })
            expect(label?.alignment)
                .toBe(TextAlignment.Right)
        }

        expect(items.filter(item => item.key?.startsWith('y-label')).map(item => item.axisValue))
            .toEqual(valueScale.values)
    })

    it('Should put x category labels below vertical section at slot centers', () => {
        const { layout, texts } = getLabels([createSeries(PlotType.Column, [10, 40, 20])])
        const { band, categoryScale } = layout.vertical

        expect(texts.get('x-category-1')?.absolute)
            .toEqual({ x: categoryScale.getSlotCenter(1), y: band.bottom + 4 })
        expect(texts.get('x-category-1')?.value)
            .toBe('C1')
    })

    it('Should skip crowded x category labels', () => {
        const { items } = getLabels([createSeries(PlotType.Line, Array<number>(400).fill(1))])
        const keys = keysOf(items, 'x-category-')

        expect(keys.length)
            .toBeLessThan(400)
        expect(keys[0])
            .toBe('x-category-0')
    })

    it('Should put bar value labels below horizontal section and categories at slot centers', () => {
        const { layout, items, texts } = getLabels([createSeries(PlotType.Bar, [10, 40])])
        const { band, categoryScale, valueScale } = layout.horizontal

        expect(keysOf(items, 'x-label-').length)
            .toBeGreaterThan(0)
        expect(texts.get(`x-label-${ String(valueScale.values[1]) }`)?.absolute.y)
            .toBe(band.bottom + 4)
        expect(texts.get('y-category-1')?.absolute)
            .toEqual({ x: layout.margin.left - 8, y: categoryScale.getSlotCenter(1) })
    })

    it('Should not add vertical labels to horizontal chart', () => {
        const { items } = getLabels([createSeries(PlotType.Bar, [10, 40])])

        expect(keysOf(items, 'y-label-').concat(keysOf(items, 'x-category-')))
            .toEqual([])
    })

    it('Should not add vertical labels when vertical series are disabled', () => {
        const { items } = getLabels([
            createSeries(PlotType.Bar, [10, 40]),
            createSeries(PlotType.Line, [5, 15], { disabled: true }),
        ])

        expect(keysOf(items, 'y-label-').concat(keysOf(items, 'x-category-')))
            .toEqual([])
        expect(keysOf(items, 'y-category-').length)
            .toBe(2)
    })

    it('Should not add horizontal labels when bars are disabled', () => {
        const { items } = getLabels([
            createSeries(PlotType.Bar, [10, 40], { disabled: true }),
            createSeries(PlotType.Line, [5, 15]),
        ])

        expect(keysOf(items, 'x-label-').concat(keysOf(items, 'y-category-')))
            .toEqual([])
        expect(keysOf(items, 'x-category-').length)
            .toBe(2)
    })

    it('Should add both label sets to mixed chart', () => {
        const { items } = getLabels([createSeries(PlotType.Bar, [10, 40]), createSeries(PlotType.Line, [5, 15])])

        expect(keysOf(items, 'y-category-').length)
            .toBe(2)
        expect(keysOf(items, 'x-category-').length)
            .toBe(2)
    })

    it('Should keep long mixed-chart categories clear of zero value labels in narrow panels', () => {
        const category = 'Long category name 0 here'
        const units = new Units({ x: 5000 / 112, y: 5000 / 102 })
        const { layout, texts } = getLabels([
            createSeries(PlotType.Bar, [], { values: [{ x: 'Cat 0', y: .01 }, { x: category, y: .01 }] }),
            createSeries(PlotType.Line, [], { values: [{ x: category, y: .01 }] }),
            createSeries(PlotType.AttentionLine, [], { values: [{ x: 'Cat 0', y: .01 }] }),
        ], { xType: PlotAxisType.Text, yTitle: 'Y axis title' }, units)
        const categoryText = texts.get('x-category-0')
        const plotWidth = Math.max(units.toPxX(COORDS_MAX_X - layout.margin.left - layout.margin.right), 0)
        const labels = [...texts.entries()].filter(([, text]) => text.value === category || text.value === 'Cat 0' || text.value === '0')
        const overlaps = labels.flatMap(([firstKey, first], i) => {
            return labels.slice(i + 1).flatMap(([secondKey, second]) => {
                if (first.value === second.value) {
                    return []
                }

                const firstHalf = first.value.length * first.fontSize / 4
                const secondHalf = second.value.length * second.fontSize / 4
                const firstX = first.absolute.x / (5000 / 112)
                const secondX = second.absolute.x / (5000 / 112)
                const horizontalOverlap = Math.min(firstX + firstHalf, secondX + secondHalf)
                                          - Math.max(firstX - firstHalf, secondX - secondHalf)

                return horizontalOverlap > 3
                    && Math.abs(first.absolute.y - second.absolute.y) / (5000 / 102) < 6
                    ? [{ firstKey, secondKey, horizontalOverlap }]
                    : []
            })
        })

        if (plotWidth > 0) {
            expect(categoryText && stringWidth(categoryText.value, categoryText.fontSize) <= plotWidth)
                .toBe(true)
        } else {
            expect(categoryText)
                .toBeUndefined()
        }
        expect(overlaps)
            .toEqual([])
    })

    it('Should keep horizontal categories clear of zero values in narrow mixed panels', () => {
        const units = new Units({ x: 5000 / 112, y: 5000 / 102 })
        const series = (type: PlotType, points: { x: string; y: number | string }[] = []) => {
            return createSeries(type, [], { values: points })
        }
        const { layout, texts } = getLabels([
            series(PlotType.Bar, [{ x: 'Cat 0', y: .01 }]),
            series(PlotType.Line, [{ x: 'Long category name 0 here', y: .01 }]),
            series(PlotType.Area),
            series(PlotType.Line, [{ x: 'Long category name 0 here', y: .01 }]),
            series(PlotType.Area, [{ x: 'Long category name 1 here', y: .01 }]),
            series(PlotType.Column, [{ x: 'Long category name 1 here', y: .01 }]),
            series(PlotType.AttentionLine, [{ x: '0', y: .01 }]),
            series(PlotType.AttentionLine, [{ x: 'Long category name 1 here', y: '0.01' }]),
            series(PlotType.StackingColumn, [{ x: 'Long category name 1 here', y: .01 }]),
            series(PlotType.Bar, [{ x: 'Long category name 0 here', y: .01 }]),
            series(PlotType.Column, [{ x: 'Cat 1', y: .01 }]),
            series(PlotType.Column, [{ x: '1', y: .01 }]),
            series(PlotType.Column),
            series(PlotType.Column, [{ x: 'Cat 1', y: .01 }]),
            series(PlotType.AttentionLine, [{ x: 'Cat 0', y: .01 }]),
        ], { xType: PlotAxisType.Text, yTitle: 'Y axis title' }, units)
        expect(layout.margin.left)
            .toBeGreaterThanOrEqual(COORDS_MAX_X - layout.margin.right)
        expect(texts.has('y-category-0'))
            .toBe(false)
    })

    it('Should put x labels at ticks of continuous scale', () => {
        const values = [0, 10, 40].map(x => ({ x, y: 1 }))
        const { layout, texts } = getLabels(
            [createSeries(PlotType.Line, [], { values })],
            { xType: PlotAxisType.Number, xScale: PlotScaleType.Linear },
        )
        const { categoryScale } = layout.vertical

        expect(texts.get('x-category-2')?.value)
            .toBe('10')
        expect(texts.get('x-category-2')?.absolute.x)
            .toBe(categoryScale.getSlotCenter(1))
    })

    it('Should put bar category labels at ticks of continuous scale', () => {
        const values = [0, 10, 40].map(x => ({ x, y: 1 }))
        const { layout, texts } = getLabels(
            [createSeries(PlotType.Bar, [], { values })],
            { xType: PlotAxisType.Number, xScale: PlotScaleType.Linear },
        )

        expect(texts.get('y-category-2')?.absolute.y)
            .toBe(layout.horizontal.categoryScale.getSlotCenter(1))
    })

    it('Should drop continuous x labels crossing plot edges instead of clamping them', () => {
        const values = [0, 0.01, 40].map(x => ({ x, y: 1 }))
        const { layout, items, texts } = getLabels(
            [createSeries(PlotType.Line, [], { values })],
            { xType: PlotAxisType.Number, xScale: PlotScaleType.Linear },
        )
        const { categoryScale } = layout.vertical
        const keys = keysOf(items, 'x-category-')

        expect(keys)
            .not.toContain('x-category-0')
        expect(keys)
            .not.toContain('x-category-8')

        for (const key of keys) {
            const index = Number(key.replace('x-category-', ''))

            expect(texts.get(key)?.absolute.x)
                .toBe(categoryScale.getLabelCoordinate(index))
        }
    })

    it('Should keep the date label clear of the zero label in a short stacked plot', () => {
        const units = Units.fromSize(586, 164)
        const values = [
            421071.113, 124276453629, 4062963649, 463278004201, 1000000, 1000, 34675773466, 1000000,
            999388.613, -386140.8, 34675773466, 1000000, 2.232568371e-7, 1000000, 1000000,
            1000000, 1000000, 1000000, 1000000, 1000000, 1000000, 4.477208329e-7, 1000000,
            1000000, 1000000, 34675773466, 2.232568371e-7, 1.231867704e-8, 0.000703571, -617328,
        ]
        const series = Array.from({ length: 30 }, (_, i) => createSeries(
            PlotType.StackingColumn,
            [],
            { values: [{ x: '2025-01-01T00:00:00.000Z', y: values[i] }] },
        ))
        const { layout, texts } = getLabels(series, {
            xType: PlotAxisType.Date,
            simple: false,
            shortLabels: true,
        }, units, layout => {
            Object.defineProperty(layout.vertical.categoryScale, 'isContinuous', { value: false })
            jest.spyOn(layout.vertical.categoryScale, 'getLabelCoordinate').mockReturnValue(layout.margin.left)
            layout.vertical.band.bottom = layout.vertical.valueScale.getCoordinate(0) - units.y(4)
        })
        const zero = texts.get('y-label-0')
        const date = [...texts.values()].find(text => text.value.startsWith('1/1/2025'))

        if (!zero || !date) {
            throw new Error('Expected the zero and date labels')
        }

        const zeroLeft = zero.absolute.x - units.x(stringWidth(zero.value, zero.fontSize))
        const dateLeft = date.absolute.x - units.x(stringWidth(date.value, date.fontSize) / 2)
        const dateRight = date.absolute.x + units.x(stringWidth(date.value, date.fontSize) / 2)
        const overlap = units.toPxX(Math.min(zero.absolute.x, dateRight) - Math.max(zeroLeft, dateLeft))
        const isSameRow = Math.abs(units.toPxY(zero.absolute.y - date.absolute.y)) < 6

        expect(isSameRow && overlap > 3)
            .toBe(false)
        expect(units.toPxX(dateLeft - zero.absolute.x))
            .toBeGreaterThanOrEqual(24)
        expect(layout.vertical.valueScale.getCoordinate(0))
            .toBe(zero.absolute.y)
    })
})