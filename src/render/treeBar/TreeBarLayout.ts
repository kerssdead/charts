import { maxOf } from '@/helpers/Collections'
import { clamp } from '@/helpers/Geometry'
import { stringWidth } from '@/helpers/Text'
import type TextContext from '@/helpers/TextContext'
import {
    CELL_FONT_SIZE,
    COLUMN_GAP,
    COLUMN_MAX_SHARE,
    GAP,
    HEADER_FONT_SIZE,
    INDENT,
    NAME_MAX_SHARE,
    NAME_MIN_WIDTH,
    PADDING,
} from '@/render/treeBar/TreeBarConstants'
import * as TreeBarRowText from '@/render/treeBar/TreeBarRowText'
import TextResources from '@/static/TextResources'
import type { TreeBarColumn, TreeBarEntry } from '@/types/data/TreeBarData'

export type Column = TreeBarColumn & {
    left: number
    right: number
    width: number
}

export interface BarArea {
    x: number
    width: number
}

export function getNameWidth(entries: TreeBarEntry[], chartWidth: number, textContext?: TextContext): number {
    const width = maxOf(entries, ({ node, level }) => {
        const textWidth = maxOf(
            TreeBarRowText.getLines(node),
            line => stringWidth(line.text, TreeBarRowText.getLineFontSize(line), textContext),
        )

        return level * INDENT + TreeBarRowText.getTextOffset(node) + textWidth
    })

    const maxWidth = chartWidth * NAME_MAX_SHARE

    return clamp(width, Math.min(NAME_MIN_WIDTH, maxWidth), maxWidth)
}

export function getColumns(
    columns: TreeBarColumn[],
    entries: TreeBarEntry[],
    contentRight: number,
    { chartWidth, textContext }: { chartWidth: number; textContext?: TextContext },
): Column[] {
    const availableWidth = Math.max(contentRight - PADDING, 0)
    const gap = Math.min(COLUMN_GAP, availableWidth / Math.max(columns.length - 1, 1))
    const maxColumnWidth = Math.max(availableWidth - gap * (columns.length - 1), 0)
    const widths = columns.map(column => {
        const titleWidth = stringWidth(
            column.title + (textContext?.resources.sortAscending ?? TextResources.sortAscending),
            HEADER_FONT_SIZE,
            textContext,
        )
        const cellWidth = maxOf(entries, ({ node }) => {
            return stringWidth(
                TreeBarRowText.formatCell(node.cells?.[column.key], textContext?.locale),
                CELL_FONT_SIZE,
                textContext,
            )
        })

        return Math.min(Math.max(titleWidth, cellWidth), chartWidth * COLUMN_MAX_SHARE)
    })
    const scale = Math.min(maxColumnWidth / (widths.reduce((sum, width) => sum + width, 0) || 1), 1)
    let right = contentRight

    return [...columns].reverse().map((column, index) => {
        const width = widths[columns.length - index - 1] * scale

        const result = { ...column, left: right - width, right, width }

        right -= width + gap

        return result
    }).reverse()
}

export function getBarArea(
    nameWidth: number,
    columns: Column[],
    contentRight: number,
    barLabelWidth: number,
): BarArea {
    const x = PADDING + nameWidth + GAP
    const end = columns.length > 0 ? columns[0].left - GAP : contentRight

    return { x, width: Math.max(end - barLabelWidth - x, 0) }
}