import { ColorTheme } from '@/Theme'
import type ChartOptions from '@/types/ChartOptions'
import type ChartSettings from '@/types/ChartSettings'

const Debug = {
    log(input: ChartOptions, settings: ChartSettings, canvas: HTMLCanvasElement, theme: ColorTheme): void {
        if (!settings.enableDebugMode) {
            return
        }

        console.log('OCharts:', {
            input,
            settings,
            size: {
                width: canvas.parentElement?.clientWidth,
                height: canvas.parentElement?.clientHeight,
            },
            theme: ColorTheme[theme],
        })
    },
}

export default Debug