import { getAccessibleName } from '@/charts/AccessibleName'
import { isMenuEnabled } from '@/renderer/ChartMenu'
import { Attribute } from '@/static/Enums'
import type ChartSettings from '@/types/ChartSettings'
import type TableHint from '@/ui/TableHint'

export function applyAccessibility(
    canvas: HTMLCanvasElement,
    settings: ChartSettings,
    tableHint: TableHint,
): void {
    canvas.setAttribute(Attribute.AriaLabel, getAccessibleName(settings))
    tableHint.apply(isMenuEnabled(settings), settings.textContext?.resources)

    if (settings.disableInteractions) {
        canvas.removeAttribute(Attribute.TabIndex)
    } else {
        canvas.setAttribute(Attribute.TabIndex, '0')
    }
}