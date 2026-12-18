import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { stringWidth } from '@/helpers/Text'
import type TextContext from '@/helpers/TextContext'
import { LABEL_FONT_SIZE } from '@/render/gauge/GaugeConstants'
import { AnimationTiming } from '@/static/constants/Index'
import { TextAlignment } from '@/static/Enums'
import type Point from '@/types/Point'

export interface ValueLabel {
    key: string
    text: string
}

export type ValueLabelInRow = ValueLabel & {
    rowIndex: number
}

export function addText(
    items: QueueItemsBuilder,
    { key, text }: ValueLabel,
    { x, y }: Point,
    fontSize: number,
): void {
    items.text(text)
        .position(x, y)
        .size(fontSize)
        .align(TextAlignment.Center)
        .key(key)
        .init(AnimationTiming.gaugeLabelInit, AnimationTiming.gaugeInit, true)
}

export function getLabelsInRows(
    labels: ValueLabel[],
    firstRowWidth: number,
    rowCount: number,
    textContext?: TextContext,
): ValueLabelInRow[] {
    const labelsInRows: ValueLabelInRow[] = []

    let rowIndex = 0

    for (const label of labels) {
        if (rowIndex === 0 && stringWidth(label.text, LABEL_FONT_SIZE, textContext) > firstRowWidth) {
            rowIndex++
        }

        if (rowIndex >= rowCount) {
            break
        }

        labelsInRows.push({ ...label, rowIndex: rowIndex++ })
    }

    return labelsInRows
}