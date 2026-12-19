import { withAlpha } from '@/helpers/Color'
import type { ThemePalette } from '@/Theme'
import RenderItemBase from '@/types/interfaces/RenderItemBase'
import type Panel from '@/types/Panel'
import type RectangleDimensions from '@/types/RectangleDimensions'

const ALPHA = .3

export default class RenderItemScrollbar extends RenderItemBase {
    private thumb: RectangleDimensions | null = null

    constructor(private readonly panel: Panel) {
        super()
    }

    defaultColor(theme: ThemePalette): string {
        return withAlpha(theme.text, ALPHA)
    }

    adjust(): void {
        this.thumb = this.panel.thumb
    }

    canBeCached(): boolean {
        return false
    }

    get renderThumb(): RectangleDimensions | null {
        return this.thumb
    }

    getBounds(): { left: number; top: number; right: number; bottom: number } | null {
        if (!this.thumb) {
            return null
        }

        const { x, y, width, height } = this.thumb

        return { left: x, top: y, right: x + width, bottom: y + height }
    }
}