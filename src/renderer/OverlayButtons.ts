import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import type QueueRectangleItemBuilder from '@/builders/QueueRectangleItemBuilder'
import type Units from '@/helpers/Units'
import { Layer } from '@/static/constants/Index'
import type { FocusOrder } from '@/static/Enums'
import { TextAlignment } from '@/static/Enums'
import type { ThemePalette } from '@/Theme'
import { hoverBackground } from '@/Theme'
import type RectangleDimensions from '@/types/RectangleDimensions'

export interface ButtonRect {
    rect: RectangleDimensions
    radius: number
    hover: number
    focusOrder: FocusOrder
    onClick: () => void
}

export interface ButtonText {
    rect: RectangleDimensions
    text: string
    size: number
}

export function addButtonRect(
    items: QueueItemsBuilder,
    units: Units,
    button: ButtonRect,
    theme: ThemePalette,
): QueueRectangleItemBuilder {
    return items.rect()
        .box(units, button.rect)
        .round(units.x(button.radius))
        .fill()
        .color(hoverBackground(theme, button.hover))
        .layer(Layer.Legend + 1)
        .fixed()
        .focusable(button.focusOrder)
        .onClick(button.onClick)
}

export function addButtonText(
    items: QueueItemsBuilder,
    units: Units,
    { rect, text, size }: ButtonText,
    theme: ThemePalette,
): void {
    items.text(text)
        .position(units.x(rect.x + rect.width / 2), units.y(rect.y + rect.height / 2))
        .size(size)
        .align(TextAlignment.Center)
        .color(theme.text)
        .layer(Layer.Legend + 2)
        .fixed()
}