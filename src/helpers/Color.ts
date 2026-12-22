import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { getCanvasFactory } from '@/helpers/CanvasFactory'
import { clamp, lerp } from '@/helpers/Geometry'
import { scratchContext } from '@/helpers/ScratchCanvas'
import Palette from '@/static/constants/Palette'
import type Color from '@/types/Color'

const RESET_COLOR = '#000000'

const BLACK = '#000000'

const WHITE = '#ffffff'

const BLACK_LUMINANCE = 0

const WHITE_LUMINANCE = 1

const CONTRAST_FLARE = .05

const WHITE_TEXT_BIAS = 1.5

const PALETTE_ROUND_SHIFT = 40

const CSS_VARIABLE = /^(?:var\(\s*)?(--[\w-]+)\s*(?:,\s*([^)]+))?\)?$/

export function adjustColor(color: string, amount: number) {
    const rgb = hexToRgb(color)

    return rgb ? adjustRgb(rgb, amount) : color
}

function adjustRgb(rgb: Color, amount: number) {
    const adjustChannel = (channel: number) => toHex(channel + amount)

    return '#' + adjustChannel(rgb.r) + adjustChannel(rgb.g) + adjustChannel(rgb.b)
}

export function spreadColor(base: string, index: number, count: number, range: number): string {
    if (count === 1) {
        return base
    }

    const hex = expandHex(base)
    const rgb = parseRgb(hex)

    if (!rgb) {
        return base
    }

    const min = Math.min(rgb.r, rgb.g, rgb.b)
    const max = Math.max(rgb.r, rgb.g, rgb.b)
    const shift = Math.max(0, range - min) - Math.max(0, range - (255 - max))

    return adjustRgb(rgb, Math.round((index / (count - 1) * 2 - 1) * range) + shift) + hex.slice(7)
}

export function blendColors(from: string, to: string, ratio: number): string {
    const startHex = expandHex(from)
    const endHex = expandHex(to)
    const start = parseRgb(startHex)
    const end = parseRgb(endHex)

    if (!start || !end) {
        return to
    }

    const blendChannel = (a: number, b: number) => toHex(lerp(a, b, ratio))

    const hasAlpha = startHex.length > 7 || endHex.length > 7
    const alpha = hasAlpha ? toHex(lerp(getAlpha(startHex), getAlpha(endHex), ratio)) : ''

    return '#'
           + blendChannel(start.r, end.r)
           + blendChannel(start.g, end.g)
           + blendChannel(start.b, end.b)
           + alpha
}

function getAlpha(hex: string) {
    return hex.length > 7 ? Number.parseInt(hex.slice(7, 9), 16) : 255
}

function toHex(channel: number) {
    return Math.round(clamp(channel, 0, 255)).toString(16).padStart(2, '0')
}

export function normalizeColor(
    color: string,
    scope?: Element,
    factory: CanvasFactory = getCanvasFactory(),
): string {
    color = resolveVariable(color, scope)

    if (color.startsWith('#')) {
        const hex = expandHex(color)

        if (getHexValues(hex)) {
            return hex
        }
    }

    const ctx = scratchContext(factory)

    ctx.fillStyle = RESET_COLOR
    ctx.fillStyle = color

    const style = ctx.fillStyle
    const rgba = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/.exec(style)

    if (!rgba) {
        return style.startsWith('#') ? style : readPixel(ctx)
    }

    const alpha = style.startsWith('rgba') ? toHex(+rgba[4] * 255) : ''

    return '#' + toHex(+rgba[1]) + toHex(+rgba[2]) + toHex(+rgba[3]) + alpha
}

function resolveVariable(color: string, scope?: Element) {
    const match = CSS_VARIABLE.exec(color.trim())

    if (!match) {
        return color
    }

    const [, name, fallbackValue] = match
    const fallback = typeof (fallbackValue as unknown) === 'string'
        ? (fallbackValue).trim()
        : undefined

    if (!isStyleAvailable(scope)) {
        return fallback && fallback.length > 0 ? fallback : color
    }

    const value = getComputedStyle(scope ?? document.documentElement).getPropertyValue(name).trim()

    if (value) {
        return value
    }

    return fallback && fallback.length > 0 ? fallback : color
}

function isStyleAvailable(scope?: Element) {
    return typeof getComputedStyle === 'function' && ((scope !== undefined) || typeof document !== 'undefined')
}

function readPixel(ctx: CanvasRenderingContext2D) {
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillRect(0, 0, 1, 1)

    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data

    return '#' + toHex(r) + toHex(g) + toHex(b) + (a === 255 ? '' : toHex(a))
}

export function grayScale(color: string, amount = 1): string {
    if (amount <= 0) {
        return color
    }

    const hex = expandHex(color)
    const rgb = parseRgb(hex)

    if (!rgb) {
        return color
    }

    const gray = .3 * rgb.r + .59 * rgb.g + .11 * rgb.b

    const grayChannel = (channel: number) => toHex(lerp(channel, gray, amount))
    const alpha = hex.slice(7)

    return '#' + grayChannel(rgb.r) + grayChannel(rgb.g) + grayChannel(rgb.b) + alpha
}

export function paletteColor(index: number): string {
    const round = Math.floor(index / Palette.length)
    const shift = Math.ceil(round / 2) * PALETTE_ROUND_SHIFT * (round % 2 ? -1 : 1)

    return adjustColor(Palette[index % Palette.length], shift)
}

export function contrastTextColor(background: string): '#000000' | '#ffffff' {
    const value = luminance(background)

    return contrastRatio(value, BLACK_LUMINANCE) > contrastRatio(WHITE_LUMINANCE, value) * WHITE_TEXT_BIAS
        ? BLACK
        : WHITE
}

function contrastRatio(lighter: number, darker: number) {
    return (lighter + CONTRAST_FLARE) / (darker + CONTRAST_FLARE)
}

export function luminance(color: string): number {
    const { r, g, b } = hexToRgb(color) ?? { r: 0, g: 0, b: 0 }

    const channel = (value: number) => {
        const c = value / 255

        return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)
    }

    return .2126 * channel(r) + .7152 * channel(g) + .0722 * channel(b)
}

export function hexToRgb(hex: string): Color | null {
    return parseRgb(expandHex(hex))
}

function parseRgb(hex: string) {
    const value = getHexValues(hex)

    return value
           ? {
            r: Number.parseInt(value[1], 16),
            g: Number.parseInt(value[2], 16),
            b: Number.parseInt(value[3], 16),
        }
           : null
}

function getHexValues(str: string) {
    return /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})?$/i.exec(str)
}

function expandHex(str: string) {
    const short = /^#?([a-f\d])([a-f\d])([a-f\d])([a-f\d])?$/i.exec(str)

    if (!short) {
        return str
    }

    const [, r, g, b, a = ''] = short

    return `#${ r }${ r }${ g }${ g }${ b }${ b }${ a }${ a }`
}

export function withAlpha(color: string, alpha: number): string {
    const value = Math.round(clamp(alpha, 0, 1) * 255)

    return color.slice(0, 7) + value.toString(16).padStart(2, '0')
}