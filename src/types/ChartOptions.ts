import type { ChartType, ImageCrossOrigin, LegendPlace } from '@/static/Enums'
import type { TextOverrides } from '@/static/TextResources'
import type ChartItem from '@/types/ChartItem'
import type DropdownItem from '@/types/DropdownItem'
import type EnumInput from '@/types/EnumInput'
import type Data from '@/types/interfaces/Data'

interface CommonOptions {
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
    imageCrossOrigin?: ImageCrossOrigin
    isDarkThemeFunction?: () => boolean
    onError?: (error: unknown) => unknown
}

type ChartItemOptions = Omit<ChartItem, 'type'> & { type?: EnumInput<ChartType> }

interface SingleChart {
    type?: EnumInput<ChartType>
    data: Data
    charts?: never
    columns?: never
}

interface MultipleCharts {
    charts: ChartItemOptions[]
    columns?: number
    type?: never
    data?: never
}

type ChartOptions = (SingleChart | MultipleCharts) & CommonOptions

export default ChartOptions