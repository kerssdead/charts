import { getChartDefinition, hasLegend } from '@/charts/ChartDefinitions'
import { applyDefaultColors } from '@/charts/DefaultColors'
import type { CanvasFactory } from '@/helpers/CanvasFactory'
import { createDefaultCanvas } from '@/helpers/CanvasFactory'
import { deepClone } from '@/helpers/Collections'
import { parseEnumInput } from '@/helpers/EnumInput'
import { ImageResources } from '@/helpers/Images'
import { prefersReducedMotion } from '@/helpers/Motion'
import { CanvasTextMeasurer } from '@/helpers/TextContext'
import TextContext from '@/helpers/TextContext'
import { ChartType, LegendPlace } from '@/static/Enums'
import type ChartItem from '@/types/ChartItem'
import type ChartOptions from '@/types/ChartOptions'
import type ChartSettings from '@/types/ChartSettings'
import type Data from '@/types/interfaces/Data'

function normalizeChart(
    { type, data }: ChartItem,
    numberLocale: string | undefined,
    scope: Element | undefined,
    textContext: TextContext,
    canvasFactory: CanvasFactory,
) {
    if (!Array.isArray(Reflect.get(data, 'values'))) {
        return
    }

    const definition = getChartDefinition(type)

    definition.prepareData(data, numberLocale, textContext.resources)

    definition.normalizeData(data, numberLocale, scope, textContext.resources, canvasFactory)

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

export function normalize(
    source: ChartOptions,
    scope?: Element,
    textContext?: TextContext,
    imageResources?: ImageResources,
    canvasFactory?: CanvasFactory,
): ChartSettings {
    const { createCanvas, loadImage, ...serializable } = source
    canvasFactory ??= createCanvas ?? createDefaultCanvas

    delete serializable.canvas

    imageResources ??= new ImageResources(loadImage ?? null)

    textContext ??= new TextContext(
        source.locale,
        source.strings,
        source.fontFamily,
        new CanvasTextMeasurer(canvasFactory),
    )

    const clone = deepClone(serializable as ChartOptions)

    const charts = getCharts(clone)

    const parsedLegendPlace: unknown = parseEnumInput(LegendPlace, clone.legendPlace)
    const legendPlace = Object.values(LegendPlace).find(value => value === parsedLegendPlace) ?? LegendPlace.Bottom
    const settings = {
        ...getSettingsOptions(clone),
        charts,
        legendPlace,
        textContext,
        imageResources,
        canvasFactory,
    } as ChartSettings

    for (const chart of charts) {
        normalizeChart(chart, settings.numberLocale ?? settings.locale, scope, textContext, canvasFactory)
    }

    applyDefaultColors(settings, scope, canvasFactory)

    return applyMotionSettings(settings, charts)
}