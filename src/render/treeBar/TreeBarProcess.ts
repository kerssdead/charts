import type { QueueAction } from '@/builders/QueueItemsBuilder'
import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { maxOf } from '@/helpers/Collections'
import { getRoundedValues } from '@/helpers/Numbers'
import { short, stringWidth } from '@/helpers/Text'
import type { ProcessContext } from '@/render/ChartProcess'
import ChartProcess from '@/render/ChartProcess'
import {
    BAR_LABEL_FONT_SIZE,
    BAR_LABEL_GAP,
    HEADER_FONT_SIZE,
    HEADER_HEIGHT,
    PADDING,
    SCROLLBAR_SPACE,
    TICKS,
} from '@/render/treeBar/TreeBarConstants'
import { addClickArea, getMutedTextColor } from '@/render/treeBar/TreeBarItems'
import * as TreeBarLayout from '@/render/treeBar/TreeBarLayout'
import type { TreeBarGeometry, TreeBarRowEntry } from '@/render/treeBar/TreeBarRowItems'
import TreeBarRowItems from '@/render/treeBar/TreeBarRowItems'
import * as TreeBarRowText from '@/render/treeBar/TreeBarRowText'
import * as TreeBarSorting from '@/render/treeBar/TreeBarSorting'
import { COORDS_MAX_X, COORDS_MAX_Y, Layer } from '@/static/constants/Index'
import { TextAlignment } from '@/static/Enums'
import type ChartViewState from '@/types/ChartViewState'
import type { TreeBarEntry } from '@/types/data/TreeBarData'
import type TreeBarData from '@/types/data/TreeBarData'
import { flattenTreeBarRows, getTreeBarTotal } from '@/types/data/TreeBarData'
import type { PanelScroll } from '@/types/Panel'
import type Point from '@/types/Point'
import type ProcessSettings from '@/types/ProcessSettings'

const layoutRows = (data: TreeBarData, state: ChartViewState, locale?: string) => {
    const rows: TreeBarRowEntry[] = []
    let y = HEADER_HEIGHT

    for (const entry of TreeBarSorting.getVisibleEntries(data.values, state, {
        numberLocale: data.numberLocale,
        locale,
    })) {
        const height = TreeBarRowText.getRowHeight(entry.node)

        rows.push({ ...entry, y, height })

        y += height
    }

    return { rows, height: y }
}

export default class TreeBarProcess extends ChartProcess<TreeBarData> {
    private readonly rows: TreeBarRowEntry[]

    private readonly height: number

    private readonly geometry: TreeBarGeometry

    private readonly ticks: number[]

    private readonly rowItems: TreeBarRowItems

    constructor(data: TreeBarData, pixel: Point, settings: ProcessSettings, context: ProcessContext) {
        super(data, pixel, settings, context)

        const allEntries = flattenTreeBarRows(data.values)

        this.ticks = getRoundedValues(allEntries.map(({ node }) => getTreeBarTotal(node)), TICKS)
        this.geometry = this.getGeometry(allEntries, this.ticks)
        this.rowItems = new TreeBarRowItems(this.units, this.geometry, {
            imageCrossOrigin: settings.imageCrossOrigin,
            theme: this.theme,
            textContext: settings.textContext,
        }, {
            getPartTooltip: (part, label) => this.valueTooltip(part, label, this.formatValue(part.value ?? 0)),
            getPartData: part => TreeBarProcess.getItemData(part),
            isExpanded: row => this.state.expanded.has(row),
            onToggle: row => {
                this.state.expanded.toggle(row)
                this.onChange?.()
            },
        })

        const { rows, height } = layoutRows(data, this.state, settings.textContext?.locale)

        this.rows = rows
        this.height = height
    }

    isEmpty(): boolean {
        return this.data.values.length === 0
    }

    getScroll(): PanelScroll {
        return { top: HEADER_HEIGHT, height: this.height }
    }

    getFixedData(): QueueAction[] {
        return [(items: QueueItemsBuilder) => {
            this.addHeader(items)
        }]
    }

    getData(): QueueAction[] {
        const range = this.getVisibleRowRange()

        return this.rows.slice(range.start, range.end)
            .map(row => (items: QueueItemsBuilder) => {
                this.rowItems.add(items, row)
            })
    }

    private getGeometry(entries: TreeBarEntry[], ticks: number[]): TreeBarGeometry {
        const width = this.units.toPxX(COORDS_MAX_X)
        const contentRight = width - PADDING - SCROLLBAR_SPACE

        const nameWidth = TreeBarLayout.getNameWidth(entries, width, this.settings.textContext)
        const columns = TreeBarLayout.getColumns(
            this.data.columns ?? [],
            entries,
            contentRight,
            { chartWidth: width, textContext: this.settings.textContext },
        )
        const barLabelWidth = Math.max(maxOf(entries, ({ node }) => {
            return node.barLabel
                ? stringWidth(node.barLabel, BAR_LABEL_FONT_SIZE, this.settings.textContext) + BAR_LABEL_GAP
                : 0
        }), 0)

        return {
            width,
            nameWidth,
            columns,
            barArea: TreeBarLayout.getBarArea(nameWidth, columns, contentRight, barLabelWidth),
            barLabelWidth,
            maxTickValue: ticks[ticks.length - 1] || 1,
        }
    }

    private getVisibleRowRange() {
        const { panel, rows } = this
        const all = { start: 0, end: rows.length }

        if ((panel?.scroll === null || panel?.scroll === undefined)) {
            return all
        }

        const visibleTop = panel.scroll.top + panel.target
        const visibleBottom = panel.baseHeight + panel.target

        panel.setContentWindow(visibleTop, visibleBottom)

        return {
            start: this.findRowIndex(row => row.y + row.height / 2 >= visibleTop),
            end: this.findRowIndex(row => row.y + row.height / 2 >= visibleBottom),
        }
    }

    private findRowIndex(predicate: (row: TreeBarRowEntry) => boolean) {
        let low = 0
        let high = this.rows.length

        while (low < high) {
            const mid = (low + high) >> 1

            if (predicate(this.rows[mid])) {
                high = mid
            } else {
                low = mid + 1
            }
        }

        return low
    }

    private x(px: number) {
        return this.units.x(px)
    }

    private y(px: number) {
        return this.units.y(px)
    }

    private addHeader(items: QueueItemsBuilder) {
        this.addTicks(items)
        this.addColumnHeaders(items)

        items.line()
            .stop(this.x(PADDING), this.y(HEADER_HEIGHT))
            .stop(this.x(this.geometry.width - PADDING), this.y(HEADER_HEIGHT))
            .color(this.theme.lineAxis)
            .layer(Layer.Base)
            .key('tree-bar-header-line')
    }

    private addTicks(items: QueueItemsBuilder) {
        const { barArea, maxTickValue } = this.geometry

        if (!barArea.width) {
            return
        }

        const bodyBottom = this.y(Math.min(this.height, this.units.toPxY(COORDS_MAX_Y)))

        for (const tick of this.ticks) {
            const x = this.x(barArea.x + tick / maxTickValue * barArea.width)

            items.text(short(tick, false, this.settings.textContext?.locale))
                .position(x, this.y(HEADER_HEIGHT / 2))
                .size(HEADER_FONT_SIZE)
                .color(getMutedTextColor(this.theme))
                .key(`tree-bar-tick-${ String(tick) }`)

            items.line()
                .stop(x, this.y(HEADER_HEIGHT))
                .stop(x, bodyBottom)
                .color(this.theme.lineAxis)
                .layer(Layer.Base)
                .key(`tree-bar-tick-line-${ String(tick) }`)
        }
    }

    private addColumnHeaders(items: QueueItemsBuilder) {
        for (const column of this.geometry.columns) {
            const sortIndicator = TreeBarSorting.getSortIndicator(
                column.key,
                this.state.sort.column,
                this.state.sort.isDescending,
                this.settings.textContext?.resources,
            )

            items.text(column.title + sortIndicator)
                .position(this.x(column.right), this.y(HEADER_HEIGHT / 2))
                .size(HEADER_FONT_SIZE)
                .align(TextAlignment.Right)
                .clip(this.x(column.width))
                .key(`tree-bar-column-${ column.key }`)

            addClickArea(items, this.units, {
                x: column.left,
                y: 0,
                width: column.width,
                height: HEADER_HEIGHT,
            }, () => {
                this.sortBy(column.key)
            }).key(`tree-bar-column-${ column.key }-area`)
        }
    }

    private sortBy(columnKey: string) {
        this.state.sort.sortBy(columnKey)
        this.onChange?.()
    }
}