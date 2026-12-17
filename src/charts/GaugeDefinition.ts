import type ChartDefinition from '@/charts/ChartDefinition'
import { getValueRows } from '@/export/TableRows'
import { mergeSectors } from '@/helpers/ValueMerging'
import { normalizeValues } from '@/helpers/ValueNormalization'
import { prepareSectors } from '@/helpers/ValuePreparation'
import GaugeProcess from '@/render/gauge/GaugeProcess'
import type GaugeData from '@/types/data/GaugeData'

const GaugeDefinition: ChartDefinition<GaugeData> = {
    createProcess: (data, pixel, settings, context) => new GaugeProcess(data, pixel, settings, context),
    prepareData: prepareSectors,
    normalizeData: (data, numberLocale, scope) => {
        normalizeValues(data.values, numberLocale, scope)
    },
    mergeSameLabelValues: mergeSectors,
    getPaletteValues: data => data.values,
    getTableRows: (data, isDisabled) => getValueRows(data.values, isDisabled),
    hasLegend: () => false,
    hasMenu: true,
    hasFixedHeader: false,
}

export default GaugeDefinition