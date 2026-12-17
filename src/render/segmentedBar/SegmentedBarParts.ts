import { sum } from '@/helpers/Collections'
import { clamp } from '@/helpers/Geometry'
import { PERCENT_SCALE } from '@/render/segmentedBar/SegmentedBarConstants'
import type RectangleDimensions from '@/types/RectangleDimensions'
import type Sector from '@/types/Sector'
import type SegmentedBarStop from '@/types/SegmentedBarStop'

export interface Part {
    sector: Sector
    box: RectangleDimensions
}

export interface PartsLayout {
    parts: Part[]
    widthPerValue: number
}

export function getFullBarValue(values: Sector[], stops: SegmentedBarStop[], isPercentageMode: boolean): number {
    if (isPercentageMode) {
        return PERCENT_SCALE
    }

    const largestStopValue = Math.max(...stops.filter(stop => !stop.isPercent).map(stop => stop.value ?? 0), 0)

    return sum(values, value => value.value ?? 0) || largestStopValue || 1
}

export function getParts(
    values: Sector[],
    bar: RectangleDimensions,
    fullBarValue: number,
    minPartWidth: number,
): PartsLayout {
    const valuesBelowMinWidth = values.filter(value => {
        return (value.value ?? 0) / fullBarValue * bar.width < minPartWidth
    })
    const canFitMinWidths = valuesBelowMinWidth.length * minPartWidth < bar.width
    const minWidthValues = canFitMinWidths ? valuesBelowMinWidth : []

    const widthPerValue = (bar.width - minWidthValues.length * minPartWidth)
                          / (fullBarValue - sum(minWidthValues, value => value.value ?? 0))

    let x = bar.x

    const parts = values.map(sector => {
        const width = minWidthValues.includes(sector) ? minPartWidth : (sector.value ?? 0) * widthPerValue
        const box = { x, y: bar.y, width, height: bar.height }

        x += width

        return { sector, box }
    })

    return { parts, widthPerValue }
}

export function getStopX(
    stop: SegmentedBarStop,
    { parts, widthPerValue }: PartsLayout,
    bar: RectangleDimensions,
): number {
    if (stop.isPercent) {
        return bar.x + bar.width * clamp((stop.value ?? 0) / PERCENT_SCALE, 0, 1)
    }

    let remainingValue = Math.max(stop.value ?? 0, 0)

    for (const { sector, box } of parts) {
        const value = sector.value ?? 0

        if (remainingValue <= value) {
            return value === 0 ? box.x : box.x + box.width * remainingValue / value
        }

        remainingValue -= value
    }

    if (parts.length === 0) {
        return bar.x + remainingValue * widthPerValue
    }

    const lastPart = parts[parts.length - 1]

    return lastPart.box.x + lastPart.box.width + remainingValue * widthPerValue
}