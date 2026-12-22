import type { ChartType, LineDrawMode, PlotAxisType, PlotScaleType, PlotType } from '@/static/Enums'
import type EnumInput from '@/types/EnumInput'

/** Values accepted in chart data before OCharts prepares them for rendering. */
export interface ValueOptions {
    id?: string
    color?: string
    label?: string
    disabled?: boolean
    hideInLegend?: boolean
    pinned?: boolean
    data?: Record<string, string>
    value?: number | string | null
}

export interface PlotPointOptions {
    x: number | Date | string
    y: number | Date | string | null
    label?: string
    data?: Record<string, string>
}

export interface PlotSeriesOptions extends ValueOptions {
    type?: EnumInput<PlotType>
    values?: PlotPointOptions[]
    width?: number
    dash?: number[]
    drawMode?: EnumInput<LineDrawMode>
}

export interface PlotDataOptions {
    shortLabels?: boolean
    simple?: boolean
    yMax?: number
    xTitle?: string
    yTitle?: string
    values?: PlotSeriesOptions[]
    xType?: EnumInput<PlotAxisType>
    xScale?: EnumInput<PlotScaleType>
    yScale?: EnumInput<PlotScaleType>
    enableMerging?: boolean
}

export interface PieDataOptions {
    values?: ValueOptions[]
    innerRadius?: number
    innerTitle?: string
    labelPercent?: boolean
    enableMerging?: boolean
    startAngle?: number
}

export interface GaugeDataOptions {
    values?: ValueOptions[]
    min?: number
    max?: number
    innerRadius?: number
    enableTrack?: boolean
    disableStepLabels?: boolean
    enableMerging?: boolean
}

export interface TreeMapValueOptions extends ValueOptions {
    sectors?: ValueOptions[]
}

export interface TreeMapDataOptions {
    values?: TreeMapValueOptions[]
    padding?: number
    gap?: number
    enableMerging?: boolean
}

export interface SegmentedBarDataOptions {
    values?: ValueOptions[]
    stops?: ValueOptions[]
    leftLabel?: string
    rightLabel?: string
    percentageMode?: boolean
}

export interface TreeBarColumnOptions {
    key: string
    title: string
}

export interface TreeBarRowOptions extends ValueOptions {
    label?: string
    subLabel?: string
    image?: string
    parts?: ValueOptions[]
    barLabel?: string
    cells?: Record<string, string | number>
    expanded?: boolean
    children?: TreeBarRowOptions[]
}

export interface TreeBarDataOptions {
    values?: TreeBarRowOptions[]
    columns?: TreeBarColumnOptions[]
    sortColumn?: string
    sortDescending?: boolean
    numberLocale?: string
}

export interface HeatMapCellOptions extends ValueOptions {
    x?: string | number
    y?: string | number
}

export type HeatMapResolutionOptions = number | {
    columns: number
    rows: number
}

export interface HeatMapDataOptions {
    values?: HeatMapCellOptions[]
    xLabels?: string[]
    yLabels?: string[]
    color?: string
    colors?: string[]
    smooth?: boolean
    alive?: boolean
    radius?: number
    xTitle?: string
    yTitle?: string
    disableAxes?: boolean
    image?: string
    width?: number
    height?: number
    resolution?: HeatMapResolutionOptions
    opacity?: number
}

/** Keeps the chart identifier and accepted input data related for consumer options. */
export interface ChartDataOptionsByType {
    [ChartType.Plot]: PlotDataOptions
    [ChartType.Pie]: PieDataOptions
    [ChartType.Gauge]: GaugeDataOptions
    [ChartType.TreeMap]: TreeMapDataOptions
    [ChartType.SegmentedBar]: SegmentedBarDataOptions
    [ChartType.TreeBar]: TreeBarDataOptions
    [ChartType.HeatMap]: HeatMapDataOptions
}