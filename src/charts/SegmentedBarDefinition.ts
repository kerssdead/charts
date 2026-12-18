import type ChartDefinition from '@/charts/ChartDefinition'
import { getValueRows } from '@/export/TableRows'
import { getArrayOrEmpty } from '@/helpers/Collections'
import { normalizeSegmentedBar } from '@/helpers/ValueNormalization'
import { prepareSegmentedBar } from '@/helpers/ValuePreparation'
import SegmentedBarProcess from '@/render/segmentedBar/SegmentedBarProcess'
import type SegmentedBarData from '@/types/data/SegmentedBarData'

const SegmentedBarDefinition: ChartDefinition<SegmentedBarData> = {
    createProcess: (data, pixel, settings, context) => {
        return new SegmentedBarProcess(data, pixel, settings, context)
    },
    prepareData: prepareSegmentedBar,
    normalizeData: normalizeSegmentedBar,
    getPaletteValues: data => getArrayOrEmpty(data.values),
    getUngroupedPaletteValues: data => getArrayOrEmpty(data.stops),
    getTableRows: (data, isDisabled, texts) => getValueRows(data.values, isDisabled, undefined, texts),
    hasLegend: () => false,
    hasMenu: false,
    hasFixedHeader: false,
}

export default SegmentedBarDefinition