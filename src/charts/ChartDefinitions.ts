import type ChartDefinition from '@/charts/ChartDefinition'
import GaugeDefinition from '@/charts/GaugeDefinition'
import HeatMapDefinition from '@/charts/HeatMapDefinition'
import PieDefinition from '@/charts/PieDefinition'
import PlotDefinition from '@/charts/PlotDefinition'
import SegmentedBarDefinition from '@/charts/SegmentedBarDefinition'
import TreeBarDefinition from '@/charts/TreeBarDefinition'
import TreeMapDefinition from '@/charts/TreeMapDefinition'
import UnknownDefinition from '@/charts/UnknownDefinition'
import type ChartProcess from '@/render/ChartProcess'
import type { ProcessContext } from '@/render/ChartProcess'
import { ChartType } from '@/static/Enums'
import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'
import type { ThemePalette } from '@/Theme'
import type Value from '@/types/base/Value'
import type ChartItem from '@/types/ChartItem'
import type ChartSettings from '@/types/ChartSettings'
import type { IsDisabled } from '@/types/ChartViewState'
import type GaugeData from '@/types/data/GaugeData'
import type HeatMapData from '@/types/data/HeatMapData'
import type PieData from '@/types/data/PieData'
import type PlotData from '@/types/data/PlotData'
import type SegmentedBarData from '@/types/data/SegmentedBarData'
import type TreeBarData from '@/types/data/TreeBarData'
import type TreeData from '@/types/data/TreeData'
import type Data from '@/types/interfaces/Data'
import type Point from '@/types/Point'
import type TableData from '@/types/TableData'

interface ChartDataByType {
    [ChartType.Plot]: PlotData
    [ChartType.Pie]: PieData
    [ChartType.Gauge]: GaugeData
    [ChartType.TreeMap]: TreeData
    [ChartType.SegmentedBar]: SegmentedBarData
    [ChartType.TreeBar]: TreeBarData
    [ChartType.HeatMap]: HeatMapData
}

const definitions: { [Type in ChartType]: ChartDefinition<ChartDataByType[Type]> } = {
    [ChartType.Plot]: PlotDefinition,
    [ChartType.Pie]: PieDefinition,
    [ChartType.Gauge]: GaugeDefinition,
    [ChartType.TreeMap]: TreeMapDefinition,
    [ChartType.SegmentedBar]: SegmentedBarDefinition,
    [ChartType.TreeBar]: TreeBarDefinition,
    [ChartType.HeatMap]: HeatMapDefinition,
}

export function getChartDefinition(type: ChartType): ChartDefinition<Data> {
    const definition = definitions[type] as unknown as ChartDefinition<Data> | undefined

    return definition ?? UnknownDefinition
}

export function hasLegend(chart: ChartItem): boolean {
    return getChartDefinition(chart.type).hasLegend(chart.data)
}

export function hasMenu(chart: ChartItem): boolean {
    return getChartDefinition(chart.type).hasMenu
}

export function hasFixedHeader(chart: ChartItem): boolean {
    return getChartDefinition(chart.type).hasFixedHeader
}

export function getValuesWithChildren(chart: ChartItem): Value[] {
    const data: unknown = chart.data

    if (!data || typeof data !== 'object') {
        return []
    }

    const definition = getChartDefinition(chart.type)
    const values: unknown = Reflect.get(data, 'values')

    return definition.getValuesWithChildren?.(data as Data)
        ?? (Array.isArray(values) ? values as Value[] : [])
}

export function createProcess(
    chart: ChartItem,
    pixel: Point,
    settings: ChartSettings & { theme: ThemePalette },
    context: ProcessContext,
): ChartProcess<Data> {
    return getChartDefinition(chart.type).createProcess(chart.data, pixel, settings, context)
}

export function getTableRows(
    chart: ChartItem,
    isDisabled: IsDisabled,
    texts: Texts = TextResources,
    locale?: string,
): TableData {
    return getChartDefinition(chart.type).getTableRows(chart.data, isDisabled, texts, locale)
}

export function summarizeTable(chart: ChartItem, table: TableData, texts: Texts = TextResources): TableData {
    return getChartDefinition(chart.type).summarizeTable?.(table, texts) ?? table
}