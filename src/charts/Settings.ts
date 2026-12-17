import { getChartDefinition, hasLegend } from '@/charts/ChartDefinitions'
import { applyDefaultColors } from '@/charts/DefaultColors'
import { setCanvasFactory } from '@/helpers/Canvas'
import { deepClone } from '@/helpers/Collections'
import { parseEnumInput } from '@/helpers/EnumInput'
import { setImageLoader } from '@/helpers/Images'
import { prefersReducedMotion } from '@/helpers/Motion'
import { ChartType, LegendPlace } from '@/static/Enums'
import type ChartItem from '@/types/ChartItem'
import type ChartOptions from '@/types/ChartOptions'
import type ChartSettings from '@/types/ChartSettings'
import type Data from '@/types/interfaces/Data'

function normalizeChart({ type, data }: ChartItem, numberLocale: string | undefined, scope?: Element) {
    if (!Array.isArray(Reflect.get(data, 'values'))) {
        return
    }

    const definition = getChartDefinition(type)

    definition.prepareData(data, numberLocale)

    definition.normalizeData(data, numberLocale, scope)

    definition.mergeSameLabelValues?.(data)
}

function toChartType(type: ChartOptions['type']): ChartType {
    const parsed: unknown = parseEnumInput(ChartType, type)

    const knownType = Object.values(ChartType).find(value => value === parsed)

    if (knownType !== undefined) {
        return knownType
    }

    return typeof type === 'number' ? type as unknown as ChartType : ChartType.Plot
}

function getCharts(clone: ChartOptions): ChartItem[] {
    if (clone.charts?.length) {
        return clone.charts.map(({ type, data, ...chart }) => {
            const chartData: unknown = data

            return {
                ...chart,
                type: toChartType(type),
                data: (chartData ?? { values: [] }) as Data,
            }
        })
    }

    const data: unknown = clone.data

    return [{ type: toChartType(clone.type), data: (data ?? { values: [] }) as Data }]
}

function getSettingsOptions(clone: ChartOptions): Omit<ChartOptions, 'charts' | 'type' | 'legendPlace'> {
    const options = { ...clone }

    delete options.charts
    delete options.type
    delete options.legendPlace

    return options
}

function applyMotionSettings(settings: ChartSettings, charts: ChartItem[]): ChartSettings {
    const isStatic = settings.staticMode
    const isStaticMode = isStatic || prefersReducedMotion()

    return {
        ...settings,
        staticMode: isStaticMode,
        enableTooltip: !isStatic && !settings.disableInteractions && settings.enableTooltip,
        disableInteractions: isStatic || settings.disableInteractions,
        disableMenu: isStatic || settings.disableMenu,
        enableLegend: charts.some(hasLegend) && settings.enableLegend,
    }
}

export function normalize(source: ChartOptions, scope?: Element): ChartSettings {
    const { createCanvas, loadImage, ...serializable } = source

    delete serializable.canvas

    setCanvasFactory(createCanvas ?? null)
    setImageLoader(loadImage ?? null)

    const clone = deepClone(serializable as ChartOptions)

    const charts = getCharts(clone)

    const parsedLegendPlace: unknown = parseEnumInput(LegendPlace, clone.legendPlace)
    const legendPlace = Object.values(LegendPlace).find(value => value === parsedLegendPlace) ?? LegendPlace.Bottom
    const settings = {
        ...getSettingsOptions(clone),
        charts,
        legendPlace,
    } as ChartSettings

    for (const chart of charts) {
        normalizeChart(chart, settings.numberLocale ?? settings.locale, scope)
    }

    applyDefaultColors(settings, scope)

    return applyMotionSettings(settings, charts)
}