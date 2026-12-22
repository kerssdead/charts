import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { withAlpha } from '@/helpers/Color'
import type TextContext from '@/helpers/TextContext'
import { truncate } from '@/helpers/TextFit'
import type Units from '@/helpers/Units'
import {
    BAR_HEIGHT,
    BAR_LABEL_FONT_SIZE,
    BAR_LABEL_GAP,
    BAR_RADIUS,
    CELL_FONT_SIZE,
    GRID_WIDTH,
    IMAGE_PLACEHOLDER_ALPHA,
    IMAGE_SIZE,
    INDENT,
    LINE_HEIGHT,
    PADDING,
    ROW_APPEAR_DELAY,
    TOGGLE_LINE_WIDTH,
    TOGGLE_SIZE,
    TOGGLE_WIDTH,
    TRANSPARENT,
} from '@/render/treeBar/TreeBarConstants'
import { addClickArea, getMutedTextColor } from '@/render/treeBar/TreeBarItems'
import type { BarArea, Column } from '@/render/treeBar/TreeBarLayout'
import * as TreeBarRowText from '@/render/treeBar/TreeBarRowText'
import { Layer } from '@/static/constants/Index'
import type { ImageCrossOriginInput } from '@/static/Enums'
import { TextAlignment } from '@/static/Enums'
import type { ThemePalette } from '@/Theme'
import type { TreeBarEntry } from '@/types/data/TreeBarData'
import { getTreeBarTotal } from '@/types/data/TreeBarData'
import type ItemData from '@/types/ItemData'
import type Point from '@/types/Point'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type Sector from '@/types/Sector'
import type TreeBarRow from '@/types/TreeBarRow'

export type TreeBarRowEntry = TreeBarEntry & {
    y: number
    height: number
}

export interface TreeBarGeometry {
    width: number
    nameWidth: number
    columns: Column[]
    barArea: BarArea
    barLabelWidth: number
    maxTickValue: number
}

export interface TreeBarRowActions {
    getPartTooltip: (part: Sector, label: string) => string
    getPartData: (part: Sector) => ItemData | undefined
    isExpanded: (row: TreeBarRow) => boolean
    onToggle: (row: TreeBarRow) => void
}

export interface TreeBarRowStyle {
    imageCrossOrigin: ImageCrossOriginInput | undefined
    theme: ThemePalette
    textContext?: TextContext
}

interface RowContext {
    key: string
    node: TreeBarRow
    center: number
}

export default class TreeBarRowItems {
    private readonly imageCrossOrigin?: ImageCrossOriginInput

    private readonly theme: ThemePalette

    private readonly textContext?: TextContext

    constructor(
        private readonly units: Units,
        private readonly geometry: TreeBarGeometry,
        style: TreeBarRowStyle,
        private readonly actions: TreeBarRowActions,
    ) {
        this.imageCrossOrigin = style.imageCrossOrigin
        this.theme = style.theme
        this.textContext = style.textContext
    }

    add(items: QueueItemsBuilder, { node, level, y, height }: TreeBarRowEntry): void {
        const row = { key: `tree-bar-row-${ node.id }`, node, center: y + height / 2 }
        const left = PADDING + level * INDENT

        this.addGridLine(items, row.key, y + height)

        if (node.hasChildren) {
            this.addToggle(items, row, { x: left + TOGGLE_WIDTH / 2, y: row.center }, {
                x: PADDING,
                y,
                width: this.geometry.nameWidth,
                height,
            })
        }

        if (node.image) {
            items.image(node.image)
                .position(this.x(left + TOGGLE_WIDTH + IMAGE_SIZE / 2), this.y(row.center))
                .size(this.x(IMAGE_SIZE))
                .crossOrigin(this.imageCrossOrigin)
                .color(withAlpha(this.theme.text, IMAGE_PLACEHOLDER_ALPHA))
                .appearDelay(ROW_APPEAR_DELAY)
                .key(`${ row.key }-image`)
        }

        this.addLabels(items, row, left + TreeBarRowText.getTextOffset(node))
        this.addBarParts(items, row)

        for (const column of this.geometry.columns) {
            items.text(TreeBarRowText.formatCell(node.cells?.[column.key], this.textContext?.locale))
                .position(this.x(column.right), this.y(row.center))
                .size(CELL_FONT_SIZE)
                .align(TextAlignment.Right)
                .clip(this.x(column.width))
                .appearDelay(ROW_APPEAR_DELAY)
                .key(`${ row.key }-cell-${ column.key }`)
        }
    }

    private x(px: number) {
        return this.units.x(px)
    }

    private y(px: number) {
        return this.units.y(px)
    }

    private addGridLine(items: QueueItemsBuilder, key: string, bottom: number) {
        const gridLine = {
            x: PADDING,
            y: bottom - GRID_WIDTH,
            width: this.geometry.width - PADDING * 2,
            height: GRID_WIDTH,
        }

        items.rect()
            .box(this.units, gridLine)
            .collapse(false, false)
            .fill()
            .color(this.theme.lineAxis)
            .stroke(TRANSPARENT)
            .layer(Layer.Base)
            .appearDelay(ROW_APPEAR_DELAY)
            .key(`${ key }-line`)
    }

    private addToggle(items: QueueItemsBuilder, row: RowContext, { x, y }: Point, area: RectangleDimensions) {
        const { key, node } = row
        const size = TOGGLE_SIZE

        const points = this.actions.isExpanded(node)
            ? [[x - size, y - size / 2], [x, y + size / 2], [x + size, y - size / 2]]
            : [[x - size / 2, y - size], [x + size / 2, y], [x - size / 2, y + size]]

        const line = items.line()

        for (const [px, py] of points) {
            line.stop(this.x(px), this.y(py))
        }

        line.width(TOGGLE_LINE_WIDTH)
            .color(getMutedTextColor(this.theme))
            .layer(Layer.Data)
            .appearDelay(ROW_APPEAR_DELAY)
            .key(`${ key }-toggle`)

        addClickArea(items, this.units, area, () => {
            this.actions.onToggle(node)
        }).key(`${ key }-toggle-area`)
    }

    private addLabels(items: QueueItemsBuilder, { key, node, center }: RowContext, x: number) {
        const lines = TreeBarRowText.getLines(node)
        const width = PADDING + this.geometry.nameWidth - x

        lines.forEach((line, index) => {
            const fontSize = TreeBarRowText.getLineFontSize(line)
            const text = items.text(truncate(line.text, width, fontSize, this.textContext))
                .position(this.x(x), this.y(center + (index - (lines.length - 1) / 2) * LINE_HEIGHT))
                .size(fontSize)
                .align(TextAlignment.Left)
                .clip(this.x(width))
                .appearDelay(ROW_APPEAR_DELAY)
                .key(`${ key }-label-${ String(index) }`)

            if (line.isSubLabel) {
                text.color(getMutedTextColor(this.theme))
            }
        })
    }

    private addBarParts(items: QueueItemsBuilder, { key, node, center }: RowContext) {
        const { barArea, maxTickValue, barLabelWidth } = this.geometry
        const parts = node.parts.filter(part => (part.value ?? 0) > 0)
        const total = getTreeBarTotal(node)
        const widthPerValue = barArea.width / maxTickValue
        const top = center - BAR_HEIGHT / 2

        const barBox = {
            x: this.x(barArea.x),
            y: this.y(top),
            width: this.x(total * widthPerValue),
            height: this.y(BAR_HEIGHT),
        }

        let x = barArea.x

        parts.forEach((part, index) => {
            const partKey = `${ key }-part-${ String(index) }`
            const width = (part.value ?? 0) * widthPerValue
            const label = part.label ?? node.label.replace(/\n/g, ' ')

            items.rect()
                .box(this.units, { x, y: top, width, height: BAR_HEIGHT })
                .clip(barBox, this.x(BAR_RADIUS))
                .collapse(false, false)
                .fill()
                .color(part.color)
                .layer(Layer.Data)
                .appearDelay(ROW_APPEAR_DELAY)
                .key(partKey)
                .hoverGroup(partKey)
                .monochrome()
                .interact()
                .contextMenu()
                .tooltip(() => this.actions.getPartTooltip(part, label))
                .data(this.actions.getPartData(part))

            x += width
        })

        if (node.barLabel) {
            items.text(node.barLabel)
                .position(this.x(barArea.x + total * widthPerValue + BAR_LABEL_GAP), this.y(center))
                .size(BAR_LABEL_FONT_SIZE)
                .align(TextAlignment.Left)
                .clip(this.x(barLabelWidth))
                .appearDelay(ROW_APPEAR_DELAY)
                .key(`${ key }-bar-label`)
        }
    }
}