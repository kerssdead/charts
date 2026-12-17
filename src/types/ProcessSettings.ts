import type { ThemePalette } from '@/Theme'
import type ChartSettings from '@/types/ChartSettings'

type ProcessSettings = Pick<ChartSettings, 'valuePostfix' | 'decimals' | 'imageCrossOrigin'> & {
    theme: ThemePalette
}

export default ProcessSettings