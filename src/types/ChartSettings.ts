import type { CanvasFactory } from '@/helpers/CanvasFactory'
import type { ImageResources } from '@/helpers/Images'
import type TextContext from '@/helpers/TextContext'
import type { ImageCrossOriginInput, LegendPlace } from '@/static/Enums'
import type { TextOverrides } from '@/static/TextResources'
import type ChartItem from '@/types/ChartItem'
import type DropdownItem from '@/types/DropdownItem'

export default interface ChartSettings {
    enableLegend: boolean
    enableTooltip: boolean
    enableOther: boolean
    enableMove: boolean
    staticMode: boolean
    disableInteractions: boolean
    disableMenu: boolean
    enableDebugMode: boolean
    baseColor: string
    title: string
    ariaLabel?: string
    templateId: string
    valuePostfix: string | undefined
    decimals?: number
    legendPlace: LegendPlace
    charts: ChartItem[]
    columns?: number
    fontFamily?: string
    textContext?: TextContext
    imageResources?: ImageResources
    canvasFactory?: CanvasFactory
    locale?: string
    strings?: TextOverrides
    numberLocale?: string
    width?: string | number
    height?: string | number
    pixelRatio?: number
    contextMenu?: DropdownItem[]
    imageCrossOrigin?: ImageCrossOriginInput
    isDarkThemeFunction: (() => boolean) | undefined
    onError?: (error: unknown) => unknown
}