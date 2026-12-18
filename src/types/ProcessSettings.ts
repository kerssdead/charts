import type { ThemePalette } from '@/Theme'
import type ChartSettings from '@/types/ChartSettings'
import type ImageDimensionsProvider from '@/types/ImageDimensionsProvider'

type ProcessSettings = Pick<ChartSettings, 'valuePostfix' | 'decimals' | 'imageCrossOrigin' | 'textContext'> & {
    imageResources?: ImageDimensionsProvider
    theme: ThemePalette
}

export default ProcessSettings