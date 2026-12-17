export const SYSTEM_FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

let fontFamily = SYSTEM_FONT_FAMILY

export function getFontFamily(): string {
    return fontFamily
}

export function setFontFamily(family: string | undefined): void {
    const trimmed = family?.trim()

    fontFamily = trimmed && trimmed.length > 0 ? trimmed : SYSTEM_FONT_FAMILY
}