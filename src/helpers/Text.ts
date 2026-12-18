import { resetScratchContext, scratchContext } from '@/helpers/ScratchCanvas'
import TextContext from '@/helpers/TextContext'
import { DEFAULT_FONT_SIZE } from '@/static/constants/Index'
import { localeCached } from '@/static/Localization'

export { resetScratchContext, scratchContext }

export function clearTextWidths(context: TextContext): void {
    context.clearMeasurements()
}

export function stringWidth(text?: string, font: number = DEFAULT_FONT_SIZE, context?: TextContext): number {
    if (!text) {
        return 0
    }

    return context
        ? context.stringWidth(text, font)
        : new TextContext(undefined, undefined, undefined).stringWidth(text, font)
}

const HTML_ESCAPES: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\'': '&#39;',
}

export function escapeHtml(value?: unknown): string {
    return toText(value).replace(/[&<>"']/g, char => HTML_ESCAPES[char])
}

function toText(value: unknown): string {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return String(value)
    }

    if (value instanceof Date) {
        return value.toISOString()
    }

    if (value === null || value === undefined || typeof value === 'symbol') {
        return ''
    }

    const serialized: unknown = JSON.stringify(value)

    return typeof serialized === 'string' ? serialized : ''
}

const SHORT_THRESHOLD = 1e10

const SCIENTIFIC_THRESHOLD = 1e15

const getShortFormat = localeCached(locale => new Intl.NumberFormat(locale, {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
}))

const getFullFormat = localeCached(locale => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }))

const getScientificFormat = localeCached(locale => {
    return new Intl.NumberFormat(locale, { notation: 'scientific', maximumFractionDigits: 1 })
})

export function short(value: number, isShort: boolean, locale?: string): string {
    if (Math.abs(value) >= SCIENTIFIC_THRESHOLD) {
        return scientific(value, locale)
    }

    if (!isShort && Math.abs(value) < SHORT_THRESHOLD) {
        return getFullFormat(locale).format(value)
    }

    return getShortFormat(locale).format(value)
}

export function scientific(value: number, locale?: string): string {
    return value === 0 ? '0' : getScientificFormat(locale).format(value)
}