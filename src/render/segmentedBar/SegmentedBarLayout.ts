import { stringWidth } from '@/helpers/Text'
import type TextContext from '@/helpers/TextContext'
import type Units from '@/helpers/Units'
import {
    LABEL_FONT_SIZE,
    LABEL_GAP,
    LABEL_MAX_SHARE,
    PADDING_X,
    PADDING_Y,
    STOP_OVERFLOW,
} from '@/render/segmentedBar/SegmentedBarConstants'
import { COORDS_MAX_X, COORDS_MAX_Y } from '@/static/constants/Index'
import type RectangleDimensions from '@/types/RectangleDimensions'

export function getLabelSpace(units: Units, text?: string, textContext?: TextContext): number {
    if (!text) {
        return 0
    }

    const labelWidth = Math.min(
        units.x(stringWidth(text, LABEL_FONT_SIZE, textContext)),
        COORDS_MAX_X * LABEL_MAX_SHARE,
    )

    return labelWidth + units.x(LABEL_GAP)
}

export function getBarBox(
    units: Units,
    leftLabel?: string,
    rightLabel?: string,
    textContext?: TextContext,
): RectangleDimensions {
    const padding = units.x(PADDING_X)
    const left = padding + getLabelSpace(units, leftLabel, textContext)
    const right = padding + getLabelSpace(units, rightLabel, textContext)
    const top = units.y(PADDING_Y + STOP_OVERFLOW)

    return {
        x: left,
        y: top,
        width: Math.max(COORDS_MAX_X - left - right, 0),
        height: Math.max(COORDS_MAX_Y - top * 2, 0),
    }
}