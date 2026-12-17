import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import type QueueRectangleItemBuilder from '@/builders/QueueRectangleItemBuilder'
import { withAlpha } from '@/helpers/Color'
import type Units from '@/helpers/Units'
import { MUTED_ALPHA, TRANSPARENT } from '@/render/treeBar/TreeBarConstants'
import { Layer } from '@/static/constants/Index'
import type { ThemePalette } from '@/Theme'
import type RectangleDimensions from '@/types/RectangleDimensions'

export function getMutedTextColor(theme: ThemePalette): string {
    return withAlpha(theme.text, MUTED_ALPHA)
}

export function addClickArea(
    items: QueueItemsBuilder,
    units: Units,
    area: RectangleDimensions,
    action: () => void,
): QueueRectangleItemBuilder {
    return items.rect()
        .box(units, area)
        .fill()
        .color(TRANSPARENT)
        .layer(Layer.Base)
        .focusable()
        .onClick(action)
}