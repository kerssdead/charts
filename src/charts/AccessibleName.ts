import Formatter from '@/helpers/Formatter'
import TextResources from '@/static/TextResources'
import type ChartItem from '@/types/ChartItem'
import type ChartSettings from '@/types/ChartSettings'

const MAX_ENTRIES = 8

function describeValue(value: { label?: string; value?: number | null }, settings: ChartSettings) {
    const hasValue = typeof value.value === 'number' && Number.isFinite(value.value)

    return [
        value.label,
        hasValue ? Formatter.value(value.value ?? 0, settings.valuePostfix, settings.decimals, settings.textContext?.locale) : '',
    ]
        .filter(Boolean)
        .join(' ')
}

function describeChart(chart: ChartItem, settings: ChartSettings) {
    const values = chart.data.values
    const entries = values.slice(0, MAX_ENTRIES).map(value => describeValue(value, settings))

    if (values.length > MAX_ENTRIES) {
        entries.push('…')
    }

    return [chart.title, entries.filter(Boolean).join(', ')]
        .filter(Boolean)
        .join(': ')
}

export function getAccessibleName(settings: ChartSettings): string {
    if (settings.ariaLabel) {
        return settings.ariaLabel
    }

    const name = [settings.title, ...settings.charts.map(chart => describeChart(chart, settings))]
        .filter(Boolean)
        .join('. ')

    return name.length > 0
        ? name
        : settings.textContext?.resources.defaultImageName ?? TextResources.defaultImageName
}