import { getChartDefinition, getValuesWithChildren } from '@/charts/ChartDefinitions'
import { mergeKeyFlags, toggleKey } from '@/helpers/KeySets'
import { getGroupKey } from '@/helpers/ValueKeys'
import type { ChartType } from '@/static/Enums'
import type Value from '@/types/base/Value'
import type ChartSettings from '@/types/ChartSettings'
import ChartViewState from '@/types/ChartViewState'

interface ChartEntry {
    type: ChartType
    state: ChartViewState
}

export default class ViewState {
    private disabled = new Set<string>()

    private charts: ChartEntry[] = []

    private isShared = false

    apply(settings: ChartSettings): void {
        this.isShared = settings.charts.length > 1

        const values = settings.charts.flatMap(getValuesWithChildren)

        this.disabled = mergeKeyFlags(values.map(value => [this.getKey(value), value.disabled]), this.disabled)

        this.charts = settings.charts.map((chart, index) => {
            const previous = index < this.charts.length ? this.charts[index] : undefined
            const state = previous?.type === chart.type
                ? previous.state
                : new ChartViewState(value => this.isDisabled(value))

            getChartDefinition(chart.type).applyViewState?.(chart.data, state)

            return { type: chart.type, state }
        })
    }

    getKey(value: Value): string {
        return getGroupKey(value, this.isShared)
    }

    isDisabled(value: Value): boolean {
        return this.disabled.has(this.getKey(value))
    }

    toggleDisabled(value: Value): void {
        toggleKey(this.disabled, this.getKey(value))
    }

    getChartState(index: number): ChartViewState {
        return this.charts[index].state
    }

    reset(): void {
        this.disabled.clear()

        for (const { state } of this.charts) {
            state.pinned.clear()
        }
    }
}