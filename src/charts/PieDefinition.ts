import type ChartDefinition from '@/charts/ChartDefinition'
import { getValueRows } from '@/export/TableRows'
import { withShares } from '@/export/TableTotals'
import { getArrayOrEmpty } from '@/helpers/Collections'
import { mergeSectors } from '@/helpers/ValueMerging'
import { normalizeValues } from '@/helpers/ValueNormalization'
import { prepareSectors } from '@/helpers/ValuePreparation'
import PieProcess from '@/render/pie/PieProcess'
import TextResources from '@/static/TextResources'
import type PieData from '@/types/data/PieData'

const PieDefinition: ChartDefinition<PieData> = {
    createProcess: (data, pixel, settings, context) => new PieProcess(data, pixel, settings, context),
    prepareData: prepareSectors,
    normalizeData: (data, numberLocale, scope) => {
        normalizeValues(data.values, numberLocale, scope)
    },
    mergeSameLabelValues: mergeSectors,
    applyViewState: (data, state) => {
        state.pinned.apply(getArrayOrEmpty(data.values), sector => sector.pinned)
    },
    getPaletteValues: data => getArrayOrEmpty(data.values),
    getTableRows: (data, isDisabled) => getValueRows(data.values, isDisabled),
    summarizeTable: table => withShares(table, TextResources.value),
    hasLegend: () => true,
    hasMenu: true,
    hasFixedHeader: false,
}

export default PieDefinition