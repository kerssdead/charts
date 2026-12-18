import type ChartDefinition from '@/charts/ChartDefinition'
import { getValueRows } from '@/export/TableRows'
import { withShares } from '@/export/TableTotals'
import { getArrayOrEmpty } from '@/helpers/Collections'
import { mergeSectors } from '@/helpers/ValueMerging'
import { normalizeValues } from '@/helpers/ValueNormalization'
import { prepareSectors } from '@/helpers/ValuePreparation'
import PieProcess from '@/render/pie/PieProcess'
import type PieData from '@/types/data/PieData'

const PieDefinition: ChartDefinition<PieData> = {
    createProcess: (data, pixel, settings, context) => new PieProcess(data, pixel, settings, context),
    prepareData: prepareSectors,
    normalizeData: (data, numberLocale, scope, _texts, canvasFactory) => {
        normalizeValues(data.values, numberLocale, scope, canvasFactory)
    },
    mergeSameLabelValues: mergeSectors,
    applyViewState: (data, state) => {
        state.pinned.apply(getArrayOrEmpty(data.values), sector => sector.pinned)
    },
    getPaletteValues: data => getArrayOrEmpty(data.values),
    getTableRows: (data, isDisabled, texts) => getValueRows(data.values, isDisabled, undefined, texts),
    summarizeTable: (table, texts) => withShares(table, texts.value, texts),
    hasLegend: () => true,
    hasMenu: true,
    hasFixedHeader: false,
}

export default PieDefinition