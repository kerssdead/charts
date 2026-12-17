import type { PlotAxisType, PlotScaleType } from '@/static/Enums'
import type Data from '@/types/interfaces/Data'
import type PlotSeries from '@/types/PlotSeries'

export default interface PlotData extends Data {
    shortLabels: boolean
    simple: boolean
    yMax: number | undefined
    xTitle: string
    yTitle: string
    xType: PlotAxisType
    xScale?: PlotScaleType
    yScale?: PlotScaleType
    values: PlotSeries[]
    enableMerging: boolean
}