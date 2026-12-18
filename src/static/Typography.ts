export const SYSTEM_FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

export function normalizeFontFamily(family: string | undefined): string {
    const trimmed = family?.trim()

    return trimmed && trimmed.length > 0 ? trimmed : SYSTEM_FONT_FAMILY
}