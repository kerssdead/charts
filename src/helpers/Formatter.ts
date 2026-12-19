import { PlotAxisType } from '@/static/Enums'
import { localeCached } from '@/static/Localization'

export const DEFAULT_DECIMALS = 2

const getNumberFormats = localeCached(() => new Map<number, Intl.NumberFormat>())

const getDateFormats = localeCached(() => new Map<string, Intl.DateTimeFormat>())

interface FormatOptions {
    postfix?: string
    decimals?: number
    locale?: string
}

const Formatter = {
    number(value?: number, decimals: number = DEFAULT_DECIMALS, locale?: string): string {
        if (value === undefined) {
            return ''
        }

        if (typeof value !== 'number') {
            return String(value)
        }

        const numberFormats = getNumberFormats(locale)
        let numberFormat = numberFormats.get(decimals)

        if (!numberFormat) {
            numberFormat = new Intl.NumberFormat(locale, {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            })
            numberFormats.set(decimals, numberFormat)
        }

        return numberFormat.format(value)
    },

    toDate(value: number | Date | string): Date {
        const match = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null

        return match ? new Date(+match[1], +match[2] - 1, +match[3]) : new Date(value)
    },

    axis(value: number | Date | string, type: PlotAxisType, locale?: string): string {
        return type === PlotAxisType.Date
            ? Formatter.formatDateTime(Formatter.toDate(value), locale)
            : value.toString()
    },

    axisTicks(values: (number | Date | string)[], type: PlotAxisType, locale?: string): string[] {
        if (type !== PlotAxisType.Date) {
            return values.map(value => value.toString())
        }

        const dates = values.map(value => Formatter.toDate(value))
        const timeFormat = getDateFormat(false, true, dates.some(hasSeconds), locale)
        const dayFormat = getDateFormat(true, false, false, locale)

        return dates.map(date => hasTime(date) ? timeFormat.format(date) : dayFormat.format(date))
    },

    format(
        value: number | Date | string | undefined,
        type: PlotAxisType,
        { postfix, decimals, locale }: FormatOptions = {},
    ): string {
        let result = String(value ?? '')

        if (type === PlotAxisType.Number && !Number.isNaN(Number(value))) {
            result = Formatter.number(Number(value), decimals, locale)
        } else if (type === PlotAxisType.Date) {
            result = Formatter.toDate(value ?? '').toLocaleDateString(locale)
        }

        return result + (postfix ?? '')
    },

    value(
        value: number | Date | string | undefined,
        postfix?: string,
        decimals?: number,
        locale?: string,
    ): string {
        return Formatter.format(value, PlotAxisType.Number, { postfix, decimals, locale })
    },

    formatDateTime(date: Date, locale?: string): string {
        return getDateFormat(true, hasTime(date), hasSeconds(date), locale).format(date)
    },
}

export default Formatter

function hasTime(date: Date) {
    return date.getHours() + date.getMinutes() + date.getSeconds() + date.getMilliseconds() > 0
}

function hasSeconds(date: Date) {
    return date.getSeconds() > 0
}

function getDateFormat(withDay: boolean, withTime: boolean, withSeconds: boolean, locale?: string) {
    const dateFormats = getDateFormats(locale)
    const key = `${ String(withDay) }-${ String(withTime) }-${ String(withSeconds) }`
    let format = dateFormats.get(key)

    if (!format) {
        format = new Intl.DateTimeFormat(locale, {
            ...(withDay ? { year: 'numeric', month: 'numeric', day: 'numeric' } : {}),
            ...(withTime
                ? { hour: 'numeric', minute: '2-digit', second: withSeconds ? '2-digit' : undefined }
                : {}),
        })
        dateFormats.set(key, format)
    }

    return format
}