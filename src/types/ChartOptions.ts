import type { ChartType, ImageCrossOriginInput, LegendPlace } from '@/static/Enums'
import type { TextOverrides } from '@/static/TextResources'
import type { ChartDataOptionsByType, ValueOptions } from '@/types/ChartDataOptions'
import type DropdownItem from '@/types/DropdownItem'
import type EnumInput from '@/types/EnumInput'

export interface ChartCommonOptions {
    enableLegend?: boolean
    enableTooltip?: boolean
    enableOther?: boolean
    enableMove?: boolean
    staticMode?: boolean
    disableInteractions?: boolean
    disableMenu?: boolean
    enableDebugMode?: boolean
    baseColor?: string
    title?: string
    ariaLabel?: string
    templateId?: string
    valuePostfix?: string
    decimals?: number
    legendPlace?: EnumInput<LegendPlace>
    fontFamily?: string
    locale?: string
    strings?: TextOverrides
    numberLocale?: string
    width?: string | number
    height?: string | number
    pixelRatio?: number
    canvas?: HTMLCanvasElement
    createCanvas?: (width: number, height: number) => HTMLCanvasElement
    loadImage?: (src: string) => Promise<CanvasImageSource>
    contextMenu?: DropdownItem[]
    imageCrossOrigin?: ImageCrossOriginOption
    isDarkThemeFunction?: () => boolean
    onError?: (error: unknown) => unknown
}

export type ImageCrossOriginOption = ImageCrossOriginInput

export type ChartTypeInput = ChartType | `${ChartType}`

type PlotChartTypeInput = ChartType.Plot | `${ChartType.Plot}`

type ChartTypeOption<Type extends ChartTypeInput> = [Type | `${Type}`] extends [PlotChartTypeInput]
    ? { type?: Type | `${Type}` }
    : { type: Type | `${Type}` }

type ChartDataFor<Type extends ChartTypeInput> = ChartDataOptionsByType[Extract<ChartType, Type | `${Type}`>]

/** Options for one chart with data fields selected by its chart type. */
export type ChartOptionsFor<Type extends ChartTypeInput = ChartType.Plot> = ChartCommonOptions
    & ChartTypeOption<Type>
    & { data: ChartDataFor<NoInfer<Type>>; charts?: never; columns?: never }

interface NumericChartOptions extends ChartCommonOptions {
    type: number
    data: { values?: ValueOptions[] }
    charts?: never
    columns?: never
}

type KnownChartOptions = { [Type in ChartType]: ChartOptionsFor<Type> }[ChartType]

type SingleChart = KnownChartOptions | NumericChartOptions

type ChartItemOptionsFor<Type extends ChartType> = ChartTypeOption<Type>
    & { data: ChartDataOptionsByType[Type]; title?: string }

interface NumericChartItemOptions {
    type: number
    data: { values?: ValueOptions[] }
    title?: string
}

type ChartItemOptions = { [Type in ChartType]: ChartItemOptionsFor<Type> }[ChartType] | NumericChartItemOptions

interface MultipleCharts {
    charts: ChartItemOptions[]
    columns?: number
    type?: never
    data?: never
}

type ChartOptions = SingleChart | (MultipleCharts & ChartCommonOptions)

export default ChartOptions