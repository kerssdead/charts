import { hasLegend } from '@/charts/ChartDefinitions'
import type ViewState from '@/charts/ViewState'
import { AnimationTiming } from '@/static/constants/Index'
import type Value from '@/types/base/Value'
import type ChartSettings from '@/types/ChartSettings'

export default class LegendValues {
    private values: Value[] = []

    private readonly toggles = new Map<string, DOMHighResTimeStamp | null>()

    constructor(private settings: ChartSettings, private readonly viewState: ViewState) {
        this.values = LegendValues.getValues(settings)
    }

    private static getValues(settings: ChartSettings): Value[] {
        return settings.charts.filter(hasLegend).flatMap(chart => chart.data.values)
    }

    get isToggling(): boolean {
        return this.toggles.size > 0
    }

    apply(settings: ChartSettings): void {
        this.settings = settings
        this.values = LegendValues.getValues(settings)
    }

    getVisible(): Value[] {
        const visible = new Map<string, Value>()

        for (const value of this.values) {
            if (value.hideInLegend) {
                continue
            }

            const key = this.getKey(value)

            if (!visible.has(key)) {
                visible.set(key, value)
            }
        }

        return [...visible.values()]
    }

    getKey(value: Value): string {
        return this.viewState.getKey(value)
    }

    isDisabled(value: Value): boolean {
        return this.viewState.isDisabled(value)
    }

    toggle(value: Value): boolean {
        const key = this.getKey(value)

        if (this.toggles.has(key) || !value.canToggle()) {
            return false
        }

        this.viewState.toggleDisabled(value)

        if (!this.settings.staticMode) {
            this.toggles.set(key, null)
        }

        return true
    }

    reset(): void {
        this.toggles.clear()
        this.viewState.reset()
    }

    updateToggles(now: DOMHighResTimeStamp): void {
        for (const [key, start] of this.toggles) {
            if ((start === null)) {
                this.toggles.set(key, now)
            } else if (now - start >= AnimationTiming.legend) {
                this.toggles.delete(key)
            }
        }
    }

    clear(): void {
        this.toggles.clear()
    }
}