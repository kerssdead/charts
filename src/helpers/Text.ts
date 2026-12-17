import { createCanvas, getContext, onCanvasFactoryChange } from '@/helpers/Canvas'
import { DEFAULT_FONT_SIZE } from '@/static/constants/Index'
import { localeCached } from '@/static/Localization'
import { getFontFamily } from '@/static/Typography'

const MEASURE_FONT_SIZE = 100

const SCRATCH_SIZE = 1

let scratch: CanvasRenderingContext2D | null = null

let scratchFontFamily: string | undefined

export function scratchContext(): CanvasRenderingContext2D {
    if (!scratch) {
        onCanvasFactoryChange(resetScratchContext)

        const canvas = createCanvas(SCRATCH_SIZE, SCRATCH_SIZE)

        scratch = getContext(canvas)
    }

    const fontFamily = getFontFamily()

    if (fontFamily !== scratchFontFamily) {
        scratchFontFamily = fontFamily
        scratch.font = `${ String(MEASURE_FONT_SIZE) }px ${ fontFamily }`
    }

    return scratch
}

export function resetScratchContext(): void {
    scratch = null
    scratchFontFamily = undefined
}

const MEASURE_CACHE_LIMIT = 10000

const textWidths = new Map<string, number>()

let cachedFontFamily: string | undefined

export function clearTextWidths(): void {
    textWidths.clear()
}

export function stringWidth(text: string | undefined, font: number = DEFAULT_FONT_SIZE): number {
    if (!text) {
        return 0
    }

    refreshFontCache()

    return getTextWidth(text) * font
}

function refreshFontCache(): void {
    const fontFamily = getFontFamily()

    if (fontFamily !== cachedFontFamily) {
        cachedFontFamily = fontFamily
        clearTextWidths()
    }
}

function getTextWidth(text: string): number {
    const cachedWidth = textWidths.get(text)

    if (cachedWidth !== undefined) {
        return cachedWidth
    }

    clearOldestTextWidths()

    const width = scratchContext().measureText(text).width / MEASURE_FONT_SIZE

    textWidths.set(text, width)

    return width
}

function clearOldestTextWidths(): void {
    if (textWidths.size < MEASURE_CACHE_LIMIT) {
        return
    }

    let remaining = MEASURE_CACHE_LIMIT / 2

    for (const key of textWidths.keys()) {
        textWidths.delete(key)

        if (--remaining === 0) {
            return
        }
    }
}

const HTML_ESCAPES: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\'': '&#39;',
}

export function escapeHtml(value: unknown): string {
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

export function short(value: number, isShort: boolean): string {
    if (Math.abs(value) >= SCIENTIFIC_THRESHOLD) {
        return scientific(value)
    }

    if (!isShort && Math.abs(value) < SHORT_THRESHOLD) {
        return getFullFormat().format(value)
    }

    return getShortFormat().format(value)
}

export function scientific(value: number): string {
    return value === 0 ? '0' : getScientificFormat().format(value)
}