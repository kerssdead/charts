import { getLogAxisValues } from '@/helpers/AxisTicks'
import { getRoundedValues } from '@/helpers/Numbers'
import { getStackKey } from '@/render/plot/PlotColumnGroups'
import { AXIS_VALUE_COUNT } from '@/render/plot/PlotConstants'
import { PlotScaleType, PlotType } from '@/static/Enums'
import { getY } from '@/types/PlotPoint'
import type PlotSeries from '@/types/PlotSeries'

interface AxisValueBuckets {
    xValues: number[]
    yValues: number[]
    stacks: Map<string, number>
}

function appendAxisValue(
    item: PlotSeries,
    point: PlotSeries['values'][number],
    { xValues, yValues, stacks }: AxisValueBuckets,
): void {
    const y = getY(point)

    if (y === null) {
        return
    }

    if (item.type === PlotType.Bar) {
        xValues.push(y)
    } else if (item.type === PlotType.StackingColumn) {
        const key = getStackKey(point)

        stacks.set(key, (stacks.get(key) ?? 0) + y)
    } else {
        yValues.push(y)
    }
}

export function getAxisValues(
    series: PlotSeries[],
    yMax: number | undefined,
    hasOnlyBarSeries: boolean,
    yScale = PlotScaleType.Linear,
): { yAxisValues: number[]; xAxisValues: number[] } {
    const stacks = new Map<string, number>()
    const yValues: number[] = []
    const xValues: number[] = []
    const buckets = { xValues, yValues, stacks }

    for (const item of series) {
        for (const value of item.values) {
            appendAxisValue(item, value, buckets)
        }
    }

    const getValues = (values: number[], max: number | undefined) => {
        if (yScale === PlotScaleType.Log) {
            return getLogAxisValues(values, max)
        }

        return getRoundedValues(values, AXIS_VALUE_COUNT, max)
    }

    return {
        yAxisValues: getValues(stacks.size > 0 ? [...stacks.values(), ...yValues] : yValues, yMax),
        xAxisValues: getValues(xValues, hasOnlyBarSeries ? yMax : undefined),
    }
}