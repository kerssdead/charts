import ChartClass from '@/Chart'
import type { ChartType } from '@/static/Enums'
import type ChartOptions from '@/types/ChartOptions'
import type { ChartOptionsFor, ChartTypeInput } from '@/types/ChartOptions'

export type ChartInstance = InstanceType<typeof ChartClass>

function chart<Type extends ChartTypeInput = ChartType.Plot>(
    context: HTMLElement | HTMLCanvasElement | null,
    options: ChartOptionsFor<Type>,
): ChartInstance
function chart(context: HTMLElement | HTMLCanvasElement | null, options: ChartOptions): ChartInstance
function chart(
    context: HTMLElement | HTMLCanvasElement | null,
    options: ChartOptions | ChartOptionsFor<ChartType>,
): ChartInstance {
    return new ChartClass(context, options as ChartOptions)
}

const OCharts = { chart }

if (typeof window !== 'undefined') {
    Object.assign(window, { OCharts })
}

export default OCharts
export { chart }
export {
    ChartType,
    LegendPlace,
    LineDrawMode,
    PlotAxisType,
    PlotScaleType,
    PlotType,
} from '@/static/Enums'
export type { TextOverrides as ChartTextOverrides } from '@/static/TextResources'
export type {
    ChartDataOptionsByType,
    GaugeDataOptions,
    HeatMapCellOptions,
    HeatMapDataOptions,
    HeatMapResolutionOptions,
    PieDataOptions,
    PlotDataOptions,
    PlotPointOptions,
    PlotSeriesOptions,
    SegmentedBarDataOptions,
    TreeBarColumnOptions,
    TreeBarDataOptions,
    TreeBarRowOptions,
    TreeMapDataOptions,
    TreeMapValueOptions,
    ValueOptions,
} from '@/types/ChartDataOptions'
export type {
    ChartCommonOptions,
    default as ChartOptions,
    ChartOptionsFor,
    ChartTypeInput,
    ImageCrossOriginOption,
} from '@/types/ChartOptions'
export type { default as ChartSettings } from '@/types/ChartOptions'
export type { default as ContextMenuItem } from '@/types/DropdownItem'
export type { default as EnumInput } from '@/types/EnumInput'