import type { ThemePalette } from '@/Theme'

interface RendererTheme {
    getPalette: () => ThemePalette
    sync: () => boolean
}

export default RendererTheme