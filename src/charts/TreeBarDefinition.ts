import type ChartDefinition from '@/charts/ChartDefinition'
import { getTreeBarRows } from '@/export/TableRows'
import { normalizeTreeBarRows } from '@/helpers/ValueNormalization'
import { prepareTreeBarRows } from '@/helpers/ValuePreparation'
import TreeBarProcess from '@/render/treeBar/TreeBarProcess'
import type TreeBarData from '@/types/data/TreeBarData'
import { applyTreeBarViewState, colorTreeBarRows, getAllTreeBarRows } from '@/types/data/TreeBarData'

const TreeBarDefinition: ChartDefinition<TreeBarData> = {
    createProcess: (data, pixel, settings, context) => new TreeBarProcess(data, pixel, settings, context),
    prepareData: prepareTreeBarRows,
    normalizeData: (data, numberLocale, scope, texts, canvasFactory) => {
        normalizeTreeBarRows(data.values, numberLocale, scope, texts, canvasFactory)
    },
    applyViewState: applyTreeBarViewState,
    getValuesWithChildren: data => getAllTreeBarRows(data.values),
    getPaletteValues: () => [],
    applyOwnColors: (data, baseColor) => {
        colorTreeBarRows(data.values, baseColor)
    },
    getTableRows: (data, isDisabled, texts) => getTreeBarRows(data, isDisabled, texts),
    hasLegend: () => false,
    hasMenu: true,
    hasFixedHeader: true,
}

export default TreeBarDefinition