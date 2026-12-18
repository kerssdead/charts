import type { CanvasFactory } from '@/helpers/CanvasFactory'
import type { ProcessContext } from '@/render/ChartProcess'
import type ChartProcess from '@/render/ChartProcess'
import type { TextResources } from '@/static/TextResources'
import type { ThemePalette } from '@/Theme'
import type Value from '@/types/base/Value'
import type ChartSettings from '@/types/ChartSettings'
import type { IsDisabled } from '@/types/ChartViewState'
import type ChartViewState from '@/types/ChartViewState'
import type Data from '@/types/interfaces/Data'
import type Point from '@/types/Point'
import type TableData from '@/types/TableData'

interface ChartDefinition<TData extends Data> {
    createProcess: (
        data: TData,
        pixel: Point,
        settings: ChartSettings & { theme: ThemePalette },
        context: ProcessContext,
    ) => ChartProcess<TData>
    prepareData: (data: TData, numberLocale: string | undefined, texts: TextResources) => void
    normalizeData: (
        data: TData,
        numberLocale: string | undefined,
        scope: Element | undefined,
        texts: TextResources,
        canvasFactory: CanvasFactory,
    ) => void
    mergeSameLabelValues?: (data: TData) => void
    applyViewState?: (data: TData, state: ChartViewState) => void
    getValuesWithChildren?: (data: TData) => Value[]
    getPaletteValues: (data: TData) => Value[]
    getUngroupedPaletteValues?: (data: TData) => Value[]
    applyOwnColors?: (data: TData, baseColor: string) => void
    getTableRows: (data: TData, isDisabled: IsDisabled, texts: TextResources, locale?: string) => TableData
    summarizeTable?: (table: TableData, texts: TextResources) => TableData
    hasLegend: (data: TData) => boolean
    hasMenu: boolean
    hasFixedHeader: boolean
}

export default ChartDefinition