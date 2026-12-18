import type ChartDefinition from '@/charts/ChartDefinition'
import { getPlotRows } from '@/export/TableRows'
import { withRowTotals } from '@/export/TableTotals'
import { getArrayOrEmpty } from '@/helpers/Collections'
import { mergeSeries } from '@/helpers/ValueMerging'
import { normalizeSeries } from '@/helpers/ValueNormalization'
import { prepareSeries } from '@/helpers/ValuePreparation'
import PlotProcess from '@/render/plot/PlotProcess'
import type PlotData from '@/types/data/PlotData'

const PlotDefinition: ChartDefinition<PlotData> = {
    createProcess: (data, pixel, settings, context) => new PlotProcess(data, pixel, settings, context),
    prepareData: prepareSeries,
    normalizeData: normalizeSeries,
    mergeSameLabelValues: mergeSeries,
    getPaletteValues: data => getArrayOrEmpty(data.values),
    getTableRows: (data, isDisabled, texts, locale) => getPlotRows(data, isDisabled, texts, locale),
    summarizeTable: (table, texts) => withRowTotals(table, texts),
    hasLegend: () => true,
    hasMenu: true,
    hasFixedHeader: false,
}

export default PlotDefinition