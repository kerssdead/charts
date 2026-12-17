import type ChartDefinition from '@/charts/ChartDefinition'
import { getValueRows } from '@/export/TableRows'
import { withShares } from '@/export/TableTotals'
import { getArrayOrEmpty } from '@/helpers/Collections'
import { mergeTreeValues } from '@/helpers/ValueMerging'
import { normalizeTreeValues } from '@/helpers/ValueNormalization'
import { prepareSectors } from '@/helpers/ValuePreparation'
import TreeMapProcess from '@/render/tree/TreeMapProcess'
import TextResources from '@/static/TextResources'
import type TreeData from '@/types/data/TreeData'
import { getTreeSum } from '@/types/data/TreeData'

const TreeMapDefinition: ChartDefinition<TreeData> = {
    createProcess: (data, pixel, settings, context) => new TreeMapProcess(data, pixel, settings, context),
    prepareData: prepareSectors,
    normalizeData: normalizeTreeValues,
    mergeSameLabelValues: mergeTreeValues,
    getPaletteValues: data => getArrayOrEmpty(data.values),
    getTableRows: (data, isDisabled) => getValueRows(data.values, isDisabled, getTreeSum),
    summarizeTable: table => withShares(table, TextResources.value),
    hasLegend: data => getArrayOrEmpty(data.values).length > 1,
    hasMenu: true,
    hasFixedHeader: false,
}

export default TreeMapDefinition