import type ChartDefinition from '@/charts/ChartDefinition'
import noop from '@/helpers/Noop'
import ChartProcess from '@/render/ChartProcess'
import type Data from '@/types/interfaces/Data'

class UnknownProcess extends ChartProcess<Data> {
    getData() {
        return []
    }

    isEmpty() {
        return false
    }
}

const UnknownDefinition: ChartDefinition<Data> = {
    createProcess: (data, pixel, settings, context) => new UnknownProcess(data, pixel, settings, context),
    prepareData: () => {
        noop()
    },
    normalizeData: () => {
        noop()
    },
    getPaletteValues: () => [],
    getTableRows: () => ({ headers: [], values: [] }),
    hasLegend: () => false,
    hasMenu: false,
    hasFixedHeader: false,
}

export default UnknownDefinition