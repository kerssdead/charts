import type { QueueAction } from '@/builders/QueueItemsBuilder'
import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import type PlotItemStyle from '@/render/plot/PlotItemStyle'
import type PlotLayout from '@/render/plot/PlotLayout'
import { COORDS_MAX_X } from '@/static/constants/Index'
import { PlotType } from '@/static/Enums'
import type PlotPoint from '@/types/PlotPoint'
import { getY } from '@/types/PlotPoint'
import type PlotSeries from '@/types/PlotSeries'

interface LineStop {
    value: PlotPoint
    y: number | null
    slot: number
}

type VisibleLineStop = Omit<LineStop, 'y'> & { y: number }

export default class PlotLineItems {
    constructor(private readonly layout: PlotLayout, private readonly style: PlotItemStyle) {
    }

    getItems(series: PlotSeries) {
        const { layout } = this
        const { categoryScale, valueScale, baseline } = layout.vertical
        const getValueTooltip = this.style.getValueTooltip

        return (items: QueueItemsBuilder): void => {
            this.getUnbrokenRuns(series).forEach((run, runIndex) => {
                const line = items.line()

                run.forEach(({ value, y, slot }) => {
                    const x = categoryScale.getSlotCenter(slot)
                    const coordinate = valueScale.getCoordinate(y)

                    if (getValueTooltip) {
                        line.stop(x, coordinate, () => getValueTooltip(series, value))
                    } else {
                        line.stop(x, coordinate)
                    }
                })

                line.clip(this.plotBox)
                    .dash(Array.isArray(series.dash) ? series.dash : [])
                    .drawMode(series.drawMode)
                    .gradient()

                if (series.type === PlotType.Area) {
                    line.area(baseline)
                }

                this.style.styleLine(line, series, `line-${ String(runIndex) }`)
            })
        }
    }

    private getUnbrokenRuns(series: PlotSeries) {
        const { valueScale } = this.layout.vertical
        const runs: VisibleLineStop[][] = []
        let run: VisibleLineStop[] = []

        for (const stop of this.getSortedStops(series)) {
            if (valueScale.canShow(stop.y)) {
                run.push(stop as VisibleLineStop)
            } else if (run.length > 0) {
                runs.push(run)
                run = []
            }
        }

        if (run.length > 0) {
            runs.push(run)
        }

        return runs
    }

    private getSortedStops(series: PlotSeries): LineStop[] {
        const { categoryScale } = this.layout.vertical
        const stops: LineStop[] = []
        let isSorted = true
        let previousSlot = -Infinity

        for (const value of series.values) {
            const slot = categoryScale.getSlot(value)

            isSorted &&= slot >= previousSlot
            previousSlot = slot
            stops.push({ value, y: getY(value), slot })
        }

        if (!isSorted) {
            stops.sort((a, b) => a.slot - b.slot)
        }

        return stops
    }

    getAttentionItems(series: PlotSeries): QueueAction {
        const { layout } = this

        const { valueScale } = layout.vertical

        const value = series.values.length > 0 ? getY(series.values[0]) : null

        if (!valueScale.canShow(value)) {
            return QueueItemsBuilder.empty
        }

        const y = valueScale.getCoordinate(value)

        const x1 = layout.margin.left
        const x2 = COORDS_MAX_X - layout.margin.right

        return (items: QueueItemsBuilder) => {
            this.style.styleLine(items.line().stop(x1, y).stop(x2, y).clip(this.plotBox), series, 'attention')
        }
    }

    private get plotBox() {
        const { margin, vertical } = this.layout
        const { top, bottom } = vertical.band

        return {
            x: margin.left,
            y: top,
            width: COORDS_MAX_X - margin.left - margin.right,
            height: bottom - top,
        }
    }
}