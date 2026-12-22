export const SYSTEM_FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

export function normalizeFontFamily(family: string | undefined) {
    return family?.trim() || SYSTEM_FONT_FAMILY
}