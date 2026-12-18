import { localeCached } from '@/static/Localization'

const getPercentFormats = localeCached(() => new Map<string, Intl.NumberFormat>())

export function formatPercent(
    ratio: number,
    minimumFractionDigits = 0,
    maximumFractionDigits = 1,
    locale?: string,
): string {
    const formats = getPercentFormats(locale)
    const key = `${ String(minimumFractionDigits) }-${ String(maximumFractionDigits) }`
    let format = formats.get(key)

    if (!format) {
        format = new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits, maximumFractionDigits })
        formats.set(key, format)
    }

    return format.format(ratio)
}