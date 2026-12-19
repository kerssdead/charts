import { stringWidth } from '@/helpers/Text'
import type TextContext from '@/helpers/TextContext'

export function truncate(label: string, maxWidth: number, font?: number, context?: TextContext): string {
    if (stringWidth(label, font, context) <= maxWidth) {
        return label
    }

    if (stringWidth('…', font, context) > maxWidth) {
        return ''
    }

    const chars = Array.from(label)

    let low = 0
    let high = chars.length - 1

    while (low < high) {
        const middle = Math.ceil((low + high) / 2)

        if (stringWidth(chars.slice(0, middle).join('') + '…', font, context) <= maxWidth) {
            low = middle
        } else {
            high = middle - 1
        }
    }

    return chars.slice(0, low).join('') + '…'
}

export function getFittingFontSize(
    text: string,
    availableWidth: number,
    maxFontSize: number,
    context?: TextContext,
): number {
    return Math.min(maxFontSize, availableWidth / stringWidth(text, 1, context))
}

export function getFittingFontSizeInRing(
    text: string,
    ring: { radius: number; innerRadiusRatio: number },
    options: { widthRatio: number; maxFontSize: number; context?: TextContext },
): number {
    const innerDiameter = ring.radius * ring.innerRadiusRatio * 2

    return getFittingFontSize(text, innerDiameter * options.widthRatio, options.maxFontSize, options.context)
}