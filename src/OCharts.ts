import Chart from '@/Chart'
import type ChartOptions from '@/types/ChartOptions'

const OCharts = {
    chart(context: HTMLElement | HTMLCanvasElement | null, options: ChartOptions): Chart {
        return new Chart(context, options)
    },
}

if (typeof window !== 'undefined') {
    Object.assign(window, { OCharts })
}

export default OCharts
export {
    ChartType,
    LegendPlace,
    LineDrawMode,
    PlotAxisType,
    PlotScaleType,
    PlotType,
} from '@/static/Enums'
export type { default as ChartOptions } from '@/types/ChartOptions'
export type { default as ChartSettings } from '@/types/ChartOptions'