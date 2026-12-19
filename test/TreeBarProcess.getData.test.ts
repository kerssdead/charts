import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { withAlpha } from '@/helpers/Color'
import { getRenderItemText } from '@/helpers/RenderItemShapes'
import { stringWidth } from '@/helpers/Text'
import TextContext from '@/helpers/TextContext'
import type { ProcessContext } from '@/render/ChartProcess'
import { MUTED_ALPHA } from '@/render/treeBar/TreeBarConstants'
import TreeBarProcess from '@/render/treeBar/TreeBarProcess'
import { ImageCrossOrigin } from '@/static/Enums'
import { LIGHT_THEME } from '@/Theme'
import CanvasWindow from '@/types/CanvasWindow'
import type TreeBarData from '@/types/data/TreeBarData'
import type { PanelViewport } from '@/types/Panel'
import Panel from '@/types/Panel'
import type ProcessSettings from '@/types/ProcessSettings'
import RenderItem from '@/types/RenderItem'
import type RenderItemImage from '@/types/RenderItemImage'
import type RenderItemRectangle from '@/types/RenderItemRectangle'
import type RenderItemText from '@/types/RenderItemText'
import Sector from '@/types/Sector'
import TreeBarRow from '@/types/TreeBarRow'

import { paint } from './CanvasItemPaintersTestData'
import { DARK_THEME } from './TestTheme'
import { createState } from './ViewStateTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font = 14) => (text?.length ?? 0) * font / 2,
}))

const PIXEL = { x: 5000 / 1000, y: 5000 / 400 }

const SETTINGS: ProcessSettings = {
    valuePostfix: undefined,
    theme: LIGHT_THEME,
    textContext: new TextContext('en-US', undefined, undefined, { measure: text => text.length }),
}

const BAR = { x: 104 * PIXEL.x, width: 880 * PIXEL.x }

const part = (value: number) => new Sector({ value, color: '#ff0000' })

const row = (id: string, values: number[], extra: Partial<TreeBarRow> = {}) => {
    return new TreeBarRow({ id, label: id, parts: values.map(part), ...extra })
}

function create(
    data: Partial<TreeBarData>,
    state = createState(data),
    settings = SETTINGS,
    context: Partial<ProcessContext> = {},
) {
    return new TreeBarProcess({ values: [], ...data }, PIXEL, settings, { state, ...context })
}

function getItems(process: TreeBarProcess, textContext = SETTINGS.textContext, viewport?: PanelViewport | null) {
    return new Map<string, RenderItem>(QueueItemsBuilder.build(
        [...process.getFixedData(), ...process.getData(viewport ?? undefined)],
        false,
        textContext,
    ).map(item => [item.key ?? '', item]))
}

const rect = (items: Map<string, RenderItem>, key: string) => items.get(key)?.shape as RenderItemRectangle

const texts = (items: Map<string, RenderItem>, suffix: string) => {
    return [...items.values()]
        .filter(item => item.key?.endsWith(suffix))
        .sort((a, b) => (getRenderItemText(a.shape)).absolute.y - (getRenderItemText(b.shape)).absolute.y)
        .map(item => (getRenderItemText(item.shape)).value)
}

describe('Getting tree bar data', () => {
    it('Should show only top level rows when collapsed', () => {
        const process = create({ values: [row('a', [10], { children: [row('b', [5])] }), row('c', [20])] })
        const items = getItems(process)

        expect(texts(items, '-label-0'))
            .toEqual(['a', 'c'])
        expect(process.getScroll())
            .toEqual({ top: 32, height: 32 + 36 * 2 })
    })

    it('Should show children of expanded rows with indent', () => {
        const items = getItems(create({ values: [row('a', [10], { expanded: true, children: [row('b', [5])] })] }))

        expect(texts(items, '-label-0'))
            .toEqual(['a', 'b'])
        expect((items.get('tree-bar-row-b-label-0')?.shape as RenderItemText).absolute.x - (items.get('tree-bar-row-a-label-0')?.shape as RenderItemText).absolute.x)
            .toBeCloseTo(16 * PIXEL.x)
    })

    it('Should stack parts and scale bars to rounded max', () => {
        const items = getItems(create({ values: [row('a', [10, 20]), row('b', [60])] }))

        expect(rect(items, 'tree-bar-row-a-part-0').absolute.x)
            .toBeCloseTo(BAR.x)
        expect(rect(items, 'tree-bar-row-a-part-1').absolute.x)
            .toBeCloseTo(BAR.x + BAR.width / 6)
        expect(rect(items, 'tree-bar-row-a-part-1').absolute.width)
            .toBeCloseTo(BAR.width / 3)
        expect(rect(items, 'tree-bar-row-b-part-0').absolute.width)
            .toBeCloseTo(BAR.width)
    })

    it('Should treat parts without value as zero when scaling bars', () => {
        const items = getItems(create({ values: [row('a', [60], { children: [new TreeBarRow({ id: 'b', label: 'b', parts: [new Sector({ color: '#ff0000' })] })] })] }))

        expect(rect(items, 'tree-bar-row-a-part-0').absolute.width)
            .toBeCloseTo(BAR.width)
    })

    it('Should grow row height for multiline label and sub label', () => {
        const process = create({ values: [row('a', [1], { label: 'Lorem\nIpsum', subLabel: 'Dolor' })] })

        expect(texts(getItems(process), '-label-1'))
            .toEqual(['Ipsum'])
        expect(process.getScroll().height)
            .toBe(32 + 15 * 3 + 6 * 2)
    })

    it('Should truncate row labels to the available width on narrow charts', () => {
        const label = 'Supercalifragilisticexpialidocious0'
        const process = new TreeBarProcess(
            { values: [row('a', [1], { label, cells: { col0: '0' } })], columns: [{ key: 'col0', title: '' }] },
            { x: 5000 / 320, y: 5000 / 247 },
            SETTINGS,
            { state: createState() },
        )
        const text = getItems(process).get('tree-bar-row-a-label-0')?.shape as RenderItemText

        expect(text.value)
            .not.toBe(label)
        const clipWidth = text.clipWidth

        if ((clipWidth === null)) {
            throw new Error('Expected the text to be clipped')
        }

        expect(stringWidth(text.value, 12))
            .toBeLessThanOrEqual(clipWidth / (5000 / 320))
    })

    it('Should keep cell values within narrow charts with multiple columns', () => {
        const columns = Array.from({ length: 4 }, (_, index) => ({ key: `col${ String(index) }`, title: '0' }))
        const data = {
            values: [row('a', [0], { cells: { col0: '0', col1: '0', col2: '0', col3: '0' } })],
            columns,
        } as TreeBarData
        const process = new TreeBarProcess(data, { x: 100, y: 100 }, SETTINGS, { state: createState(data) })
        const items = getItems(process)
        const cellTexts = columns.map(column => items.get(
            `tree-bar-row-a-cell-${ column.key }`,
        )?.shape as RenderItemText)

        expect(cellTexts.every(text => text.absolute.x >= 0 && text.absolute.x <= 5000))
            .toBe(true)
    })

    it('Should sort siblings by column and keep missing values last', () => {
        const cells = (value?: number | string): Partial<TreeBarRow> => {
            return { cells: value === undefined ? {} : { amount: value } }
        }

        const values = [
            row('a', [1], { ...cells(5), expanded: true, children: [row('a1', [1], cells(2)), row('a2', [1], cells(1))] }),
            row('b', [1], cells()),
            row('c', [1], cells('1,000')),
        ]

        const columns = [{ key: 'amount', title: 'Amount' }]

        expect(texts(getItems(create({ values, columns, sortColumn: 'amount' })), '-label-0'))
            .toEqual(['a', 'a2', 'a1', 'c', 'b'])
        expect(texts(getItems(create({ values, columns, sortColumn: 'amount', sortDescending: true })), '-label-0'))
            .toEqual(['c', 'a', 'a1', 'a2', 'b'])
    })

    it('Should toggle sort direction by header click', () => {
        const data = { values: [row('a', [1])], columns: [{ key: 'amount', title: 'Amount' }] } as TreeBarData
        const state = createState(data)
        const onChange = jest.fn()
        const process = create(data, state, SETTINGS, { onChange })

        getItems(process).get('tree-bar-column-amount-area')?.onClick?.()

        expect([state.sort.column, state.sort.isDescending, onChange.mock.calls.length, data.sortColumn])
            .toEqual(['amount', false, 1, undefined])

        getItems(process).get('tree-bar-column-amount-area')?.onClick?.()

        expect(state.sort.isDescending)
            .toBe(true)
    })

    it('Should toggle expanded state only for rows with children', () => {
        const parent = row('a', [1], { children: [row('b', [1])] })
        const data = { values: [parent, row('c', [1])] }
        const state = createState(data)
        const onChange = jest.fn()
        const process = create(data, state, SETTINGS, { onChange })

        const items = getItems(process)

        items.get('tree-bar-row-a-toggle-area')?.onClick?.()

        expect([state.expanded.has(parent), parent.expanded, onChange.mock.calls.length, items.has('tree-bar-row-c-toggle-area')])
            .toEqual([true, undefined, 1, false])
    })

    it('Should format number cells and show bar label', () => {
        const items = getItems(create({
            values: [row('a', [1], { cells: { amount: 1234.5, code: 'XY' }, barLabel: '1.2K' })],
            columns: [{ key: 'amount', title: 'Amount' }, { key: 'code', title: 'Code' }],
        }))

        expect([
            (items.get('tree-bar-row-a-cell-amount')?.shape as RenderItemText).value,
            (items.get('tree-bar-row-a-cell-code')?.shape as RenderItemText).value,
            (items.get('tree-bar-row-a-bar-label')?.shape as RenderItemText).value,
        ]).toEqual([(1234.5).toLocaleString('en-US', { maximumFractionDigits: 2 }), 'XY', '1.2K'])
    })

    it('Should use the theme colours for header lines and muted text', () => {
        const items = getItems(create(
            { values: [row('A', [1])] },
            undefined,
            { ...SETTINGS, theme: DARK_THEME },
        ))
        const tickKey = [...items.keys()].find(key => {
            return key.startsWith('tree-bar-tick-') && !key.includes('-line-')
        })

        expect(items.get('tree-bar-header-line')?.color)
            .toBe(DARK_THEME.lineAxis)
        expect(tickKey && items.get(tickKey)?.color)
            .toBe(withAlpha(DARK_THEME.text, MUTED_ALPHA))
    })

    it('Should keep header in fixed data and rows in scrolling data', () => {
        const process = create({ values: [row('a', [1])], columns: [{ key: 'amount', title: 'Amount' }] })

        const keys = (actions: ReturnType<TreeBarProcess['getData']>) => QueueItemsBuilder.build(actions).map(item => item.key)

        expect([keys(process.getFixedData()).includes('tree-bar-column-amount'), keys(process.getData()).includes('tree-bar-column-amount')])
            .toEqual([true, false])
        expect(keys(process.getData()).includes('tree-bar-row-a-part-0'))
            .toBe(true)
    })

    it('Should show part label and value as tooltip text', () => {
        const items = getItems(create({ values: [row('a', [7])] }))

        expect(items.get('tree-bar-row-a-part-0')?.tooltipAt({ x: 0, y: 0 }))
            .toBe('a\n7.00')
    })

    it('Should build only rows near the scroll window', () => {
        const panel = new Panel(0, { x: 0, y: 0, width: 1, height: 1 })
        const process = create(
            { values: Array.from({ length: 50 }, (_, i) => row(`r${ String(i) }`, [1])) },
            undefined,
            SETTINGS,
        )

        panel.scroll = process.getScroll()
        panel.update(new CanvasWindow(500, 400))
        const viewport = panel.getViewport()

        const labels = texts(getItems(process, SETTINGS.textContext, viewport), '-label-0')

        expect(labels.length)
            .toBeGreaterThan(0)
        expect(labels.length)
            .toBeLessThan(50)
        expect(labels[0])
            .toBe('r0')
    })

    it('Should recenter the built window after scrolling', () => {
        const panel = new Panel(0, { x: 0, y: 0, width: 1, height: 1 })
        const process = create(
            { values: Array.from({ length: 50 }, (_, i) => row(`r${ String(i) }`, [1])) },
            undefined,
            SETTINGS,
        )

        panel.scroll = process.getScroll()
        panel.update(new CanvasWindow(500, 400))
        panel.setContentWindow(panel.getViewport())
        panel.scrollTo(500)

        const labels = texts(getItems(process, SETTINGS.textContext, panel.getViewport()), '-label-0')

        expect(labels[0])
            .toBe('r14')
        expect(labels.length)
            .toBeLessThan(50)
    })

    it('Should not draw row labels below the canvas while scroll animation trails its target', () => {
        const values = Array.from({ length: 20 }, (_, index) => row(`row-${ String(index) }`, [1]))
        const data = { values } as TreeBarData
        const panel = new Panel(0, { x: 0, y: 0, width: 1, height: 1 })
        const process = new TreeBarProcess(data, PIXEL, SETTINGS, { state: createState(data) })
        const ctx = {
            font: '',
            direction: 'inherit',
            textAlign: '',
            textBaseline: '',
            save: jest.fn(),
            restore: jest.fn(),
            translate: jest.fn(),
            rotate: jest.fn(),
            rect: jest.fn(),
            clip: jest.fn(),
            fillText: jest.fn(),
        }

        panel.scroll = process.getScroll()
        panel.update(new CanvasWindow(1000, 400))
        panel.target = 100

        const labels = [...getItems(process, SETTINGS.textContext, panel.getViewport()).values()]
            .filter(item => item.key?.endsWith('-label-0'))
            .map(item => getRenderItemText(item.shape))

        for (const label of labels) {
            label.adjust(panel.body, 1, panel.window)
            paint(ctx, new RenderItem(label))
        }

        expect(ctx.fillText.mock.calls.length)
            .toBeGreaterThan(0)
        expect(ctx.fillText.mock.calls.every(([, , y]) => y <= panel.window.height))
            .toBe(true)
    })

    it('Should not render cell text below the canvas after scrolling and resizing expanded rows', () => {
        const children = Array.from({ length: 40 }, (_, index) => {
            return row(`child-${ String(index) }`, [1], { cells: { col0: 'n/a' } })
        })
        const values = [row('root', [1], { expanded: true, children, cells: { col0: 'n/a' } })]
        const data = { values, columns: [{ key: 'col0', title: 'Value' }] } as TreeBarData
        const panel = new Panel(0, { x: 0, y: 0, width: 1, height: 1 })
        const initialWindow = new CanvasWindow(830, 225)
        const initialProcess = new TreeBarProcess(data, { x: 5000 / 830, y: 5000 / 225 }, SETTINGS, {
            state: createState(data),
        })

        panel.scroll = initialProcess.getScroll()
        panel.update(initialWindow)
        panel.scrollTo(100)

        const height = 1000
        const pixel = { x: 5000 / 1000, y: 5000 / height }
        const process = new TreeBarProcess(data, pixel, SETTINGS, { state: createState(data) })

        panel.scroll = process.getScroll()
        panel.update(new CanvasWindow(1000, height))

        const cellTexts = [...getItems(process, SETTINGS.textContext, panel.getViewport()).entries()]
            .filter(([key]) => key.endsWith('-cell-col0'))
            .map(([, item]) => getRenderItemText(item.shape))

        expect(cellTexts.length)
            .toBeGreaterThan(0)
        expect(cellTexts.every(text => text.absolute.y / pixel.y - panel.offset <= height))
            .toBe(true)
    })

    it('Should load row images with the chart cross-origin mode', () => {
        const process = new TreeBarProcess(
            { values: [row('a', [1], { image: 'a.png' })] },
            PIXEL,
            { ...SETTINGS, imageCrossOrigin: ImageCrossOrigin.None },
            { state: createState() },
        )

        expect((getItems(process).get('tree-bar-row-a-image')?.shape as RenderItemImage).crossOrigin)
            .toBe(ImageCrossOrigin.None)
    })

})