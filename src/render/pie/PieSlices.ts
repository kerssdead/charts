import { sum } from '@/helpers/Collections'
import { OTHER_KEY } from '@/render/pie/PieConstants'
import { FULL_ANGLE } from '@/static/constants/Index'
import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'
import type { IsDisabled } from '@/types/ChartViewState'
import Sector from '@/types/Sector'

export interface KeyedSector {
    sector: Sector
    key: string
    groupedSectors?: Sector[]
}

export type PieSlice = KeyedSector & {
    startAngle: number
    angle: number
}

export function hasVisibleValue(sector: Sector, isDisabled: IsDisabled): boolean {
    return !isDisabled(sector) && sector.value !== null && sector.value > 0
}

export function getVisibleTotal(sectors: Sector[], isDisabled: IsDisabled): number {
    return sum(sectors.filter(sector => hasVisibleValue(sector, isDisabled)), sector => sector.value ?? 0)
}

export function getRadiansPerUnit(visibleTotal: number): number {
    return visibleTotal === 0 ? 0 : FULL_ANGLE / visibleTotal
}

export function getMiddleAngle(slice: PieSlice): number {
    return slice.startAngle + slice.angle / 2
}

export function toKeyedSectors(sectors: Sector[]): KeyedSector[] {
    return sectors.map(sector => ({ sector, key: sector.id }))
}

export function getSectorsWithSmallGroupedIntoOther(
    sectors: Sector[],
    isDisabled: IsDisabled,
    isSmall: (sector: Sector) => boolean,
    { otherColor, texts = TextResources }: { otherColor: string; texts?: Texts },
): KeyedSector[] {
    const keyedSectors = toKeyedSectors(sectors)
    const smallSectors = sectors.filter(sector => hasVisibleValue(sector, isDisabled) && isSmall(sector))

    if (smallSectors.length < 2) {
        return keyedSectors
    }

    const smallSectorSet = new Set(smallSectors)

    const otherSector = new Sector({
        label: texts.other,
        value: sum(smallSectors, sector => sector.value ?? 0),
        color: otherColor,
    })

    return [
        ...keyedSectors.filter(keyedSector => !smallSectorSet.has(keyedSector.sector)),
        { sector: otherSector, key: OTHER_KEY, groupedSectors: smallSectors },
    ]
}

export function getSlices(
    keyedSectors: KeyedSector[],
    isDisabled: IsDisabled,
    radiansPerUnit: number,
    firstAngle: number,
): PieSlice[] {
    let startAngle = firstAngle

    return keyedSectors.map(keyedSector => {
        const isVisible = hasVisibleValue(keyedSector.sector, isDisabled)
        const angle = isVisible ? (keyedSector.sector.value ?? 0) * radiansPerUnit : 0
        const slice = { ...keyedSector, startAngle, angle }

        startAngle += angle

        return slice
    })
}