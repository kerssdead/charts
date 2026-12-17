import { PlotAxisType } from '@/static/Enums'
import { getLocale, localeCached } from '@/static/Localization'

export const DEFAULT_DECIMALS = 2

const getNumberFormats = localeCached(() => new Map<number, Intl.NumberFormat>())

const getDateFormats = localeCached(() => new Map<string, Intl.DateTimeFormat>())

const Formatter = {
    number(value?: number, decimals: number = DEFAULT_DECIMALS): string {
        if (value === undefined) {
            return ''
        }

        if (typeof value !== 'number') {
            return String(value)
        }

        const numberFormats = getNumberFormats()
        let numberFormat = numberFormats.get(decimals)

        if (!numberFormat) {
            numberFormat = new Intl.NumberFormat(getLocale(), {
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

    axis(value: number | Date | string, type: PlotAxisType): string {
        return type === PlotAxisType.Date ? Formatter.formatDateTime(Formatter.toDate(value)) : value.toString()
    },

    axisTicks(values: (number | Date | string)[], type: PlotAxisType): string[] {
        if (type !== PlotAxisType.Date) {
            return values.map(value => value.toString())
        }

        const dates = values.map(value => Formatter.toDate(value))
        const timeFormat = getDateFormat(false, true, dates.some(hasSeconds))
        const dayFormat = getDateFormat(true, false, false)

        return dates.map(date => hasTime(date) ? timeFormat.format(date) : dayFormat.format(date))
    },

    format(
        value: number | Date | string | undefined,
        type: PlotAxisType,
        postfix?: string,
        decimals?: number,
    ): string {
        let result = String(value ?? '')

        if (type === PlotAxisType.Number && !Number.isNaN(Number(value))) {
            result = Formatter.number(Number(value), decimals)
        } else if (type === PlotAxisType.Date) {
            result = Formatter.toDate(value ?? '').toLocaleDateString(getLocale())
        }

        return result + (postfix ?? '')
    },

    value(value: number | Date | string | undefined, postfix?: string, decimals?: number): string {
        return Formatter.format(value, PlotAxisType.Number, postfix, decimals)
    },

    formatDateTime(date: Date): string {
        return getDateFormat(true, hasTime(date), hasSeconds(date)).format(date)
    },
}

export default Formatter

function hasTime(date: Date) {
    return date.getHours() + date.getMinutes() + date.getSeconds() + date.getMilliseconds() > 0
}

function hasSeconds(date: Date) {
    return date.getSeconds() > 0
}

function getDateFormat(withDay: boolean, withTime: boolean, withSeconds: boolean) {
    const dateFormats = getDateFormats()
    const key = `${ String(withDay) }-${ String(withTime) }-${ String(withSeconds) }`
    let format = dateFormats.get(key)

    if (!format) {
        format = new Intl.DateTimeFormat(getLocale(), {
            ...(withDay ? { year: 'numeric', month: 'numeric', day: 'numeric' } : {}),
            ...(withTime
                ? { hour: 'numeric', minute: '2-digit', second: withSeconds ? '2-digit' : undefined }
                : {}),
        })
        dateFormats.set(key, format)
    }

    return format
}