import { sum } from '@/helpers/Collections'
import { stringWidth } from '@/helpers/Text'
import type TextContext from '@/helpers/TextContext'
import {
    LABEL_FONT_SIZE,
    LEGEND_ITEM_SPACING,
    MARKER_RADIUS,
    MARKER_TEXT_GAP,
} from '@/render/gauge/GaugeConstants'
import type Sector from '@/types/Sector'

export interface LegendItem {
    key: string
    text: string
    color: string
    width: number
}

export function getLegendItems(
    sectors: Sector[],
    formatValue: (value: number) => string,
    textContext?: TextContext,
): LegendItem[] {
    return sectors.map((sector, index) => {
        const text = `${ String(sector.label) }: ${ formatValue(sector.value ?? 0) }`

        return {
            key: `gauge-label-${ String(index) }`,
            text,
            color: sector.color,
            width: MARKER_RADIUS + MARKER_TEXT_GAP + stringWidth(text, LABEL_FONT_SIZE, textContext),
        }
    })
}

export function getLegendLines(legendItems: LegendItem[], availableWidth: number): LegendItem[][] {
    const legendLines: LegendItem[][] = []

    let lastLineWidth = 0
    let lastLine: LegendItem[] | undefined

    for (const legendItem of legendItems) {
        if (lastLine && lastLineWidth + LEGEND_ITEM_SPACING + legendItem.width <= availableWidth) {
            lastLine.push(legendItem)
            lastLineWidth += LEGEND_ITEM_SPACING + legendItem.width
        } else {
            lastLine = [legendItem]
            legendLines.push(lastLine)
            lastLineWidth = legendItem.width
        }
    }

    return legendLines
}

export function getLineLeft(legendLine: LegendItem[], canvasWidth: number): number {
    return (canvasWidth - sum(legendLine, legendItem => legendItem.width)
            - LEGEND_ITEM_SPACING * (legendLine.length - 1)) / 2
}