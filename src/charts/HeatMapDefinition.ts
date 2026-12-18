import type ChartDefinition from '@/charts/ChartDefinition'
import { getHeatMapRows } from '@/export/TableRows'
import { normalizeHeatMap } from '@/helpers/ValueNormalization'
import { prepareHeatMapCells } from '@/helpers/ValuePreparation'
import HeatMapProcess from '@/render/heatMap/HeatMapProcess'
import type HeatMapData from '@/types/data/HeatMapData'

const HeatMapDefinition: ChartDefinition<HeatMapData> = {
    createProcess: (data, pixel, settings, context) => new HeatMapProcess(data, pixel, settings, context),
    prepareData: prepareHeatMapCells,
    normalizeData: normalizeHeatMap,
    applyOwnColors: (data, baseColor) => {
        data.color ||= baseColor
    },
    getPaletteValues: () => [],
    getValuesWithChildren: () => [],
    getTableRows: (data, isDisabled, texts) => getHeatMapRows(data, isDisabled, texts),
    hasLegend: () => false,
    hasMenu: true,
    hasFixedHeader: false,
}

export default HeatMapDefinition