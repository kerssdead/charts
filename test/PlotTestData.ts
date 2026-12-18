import type PlotData from '@/types/data/PlotData'

const formatValue = (value: string | number | Date | null): string | number => {
    if ((value === null)) {
        return ''
    }

    if (value instanceof Date) {
        return value.toISOString()
    }

    return value
}
import type { QueueAction } from '@/builders/QueueItemsBuilder'
import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import TextContext from '@/helpers/TextContext'
import Units from '@/helpers/Units'
import PlotItemStyle from '@/render/plot/PlotItemStyle'
import PlotLayout from '@/render/plot/PlotLayout'
import PlotSeriesGroups from '@/render/plot/PlotSeriesGroups'
import type { PlotType } from '@/static/Enums'
import type { ThemePalette } from '@/Theme'
import { LIGHT_THEME } from '@/Theme'
import PlotSeries from '@/types/PlotSeries'

import { isDisabledByFlag } from './ViewStateTestData'

export const UNITS = new Units({ x: 1, y: 1 })

const TEXT_CONTEXT = new TextContext('en-US', undefined, undefined, {
    measure: (text, fontSize) => text.length * fontSize / 2,
})

export function createSeries(type: PlotType, ys: (number | null)[], extra: Partial<PlotSeries> = {}) {
    return new PlotSeries({
        type,
        id: `series-${ type }`,
        label: `Series ${ type }`,
        color: '#ff0000',
        width: 2,
        dash: [],
        values: ys.map((y, i) => ({ x: `C${ String(i) }`, y })),
        ...extra,
    })
}

export function createPlot(
    values: PlotSeries[],
    data: Partial<PlotData> = {},
    theme: ThemePalette = LIGHT_THEME,
) {
    const plotData = { values, ...data } as PlotData
    const seriesGroups = new PlotSeriesGroups(values, isDisabledByFlag)
    const layout = new PlotLayout(plotData, UNITS, seriesGroups, TEXT_CONTEXT)
    const style = new PlotItemStyle(
        layout,
        seriesGroups,
        (series, value) => `${ series.label }: ${ String(formatValue(value.y)) }`,
        theme,
    )

    return { data: plotData, seriesGroups, layout, style }
}

export function buildItems(actions: QueueAction | QueueAction[]) {
    return QueueItemsBuilder.build(actions)
}