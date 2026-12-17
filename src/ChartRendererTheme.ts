import type RendererTheme from '@/renderer/RendererTheme'
import type Theme from '@/Theme'

export function createChartRendererTheme(
    theme: Theme,
    getIsDarkTheme: () => (() => boolean) | undefined,
): RendererTheme {
    return {
        getPalette: () => theme.palette,
        sync: () => theme.updatePalette(getIsDarkTheme()),
    }
}