import { clamp } from '@/helpers/Geometry'
import { scientific, short, stringWidth } from '@/helpers/Text'
import type TextContext from '@/helpers/TextContext'
import { truncate } from '@/helpers/TextFit'
import type Units from '@/helpers/Units'
import { AXIS_LABEL_FONT, X_LABEL_FONT, X_LABEL_SPACING } from '@/render/plot/PlotConstants'
import { COORDS_MAX_X } from '@/static/constants/Index'

export default class PlotLabelSpacing {
    constructor(
        private readonly units: Units,
        private readonly leftBoundary: number,
        private readonly plotRight: number,
        private readonly textContext?: TextContext,
    ) {
    }

    getValueLabels(values: number[], positions: number[], shortLabels: boolean): string[] {
        const variants = [shortLabels, true]
            .map(isShort => values.map(value => short(value, isShort, this.textContext?.locale)))
            .concat([values.map(value => scientific(value, this.textContext?.locale))])

        const labels = variants.find(labels => !this.isOverlapping(
            labels.length,
            index => labels[index],
            index => positions[index],
            1,
        ))
                       ?? variants[variants.length - 1]
        const every = this.getLabelStep(labels, positions, 1)

        return labels.map((label, i) => i % every === 0 ? label : '')
    }

    getLabelStep(labels: string[], positions: number[], from: number): number {
        return this.getIndexedLabelStep(labels.length, index => labels[index], index => positions[index], from)
    }

    getIndexedLabelStep(
        count: number,
        getLabel: (index: number) => string,
        getPosition: (index: number) => number,
        from: number,
    ): number {
        let every = Math.max(1, from)

        while (every < count && this.isOverlapping(count, getLabel, getPosition, every)) {
            every++
        }

        return every
    }

    fitsInPlot(text: string, x: number): boolean {
        const half = this.units.x(stringWidth(text, X_LABEL_FONT, this.textContext) / 2)

        return x - half >= this.leftBoundary && x + half <= this.plotRight
    }

    fitInPlot(text: string): string {
        const width = this.units.toPxX(this.plotRight - this.leftBoundary)

        return width >= stringWidth('…', X_LABEL_FONT, this.textContext) ? truncate(text, width, X_LABEL_FONT, this.textContext) : ''
    }

    clampLabel(text: string, x: number): number {
        const half = this.units.x(stringWidth(text, X_LABEL_FONT, this.textContext) / 2)

        return clamp(x, this.leftBoundary + half, COORDS_MAX_X - half)
    }

    clampLeftLabel(text: string, x: number): { text: string; x: number } {
        const right = clamp(x, 0, COORDS_MAX_X)
        const width = this.units.toPxX(right)

        return { text: truncate(text, width, AXIS_LABEL_FONT, this.textContext), x: right }
    }

    private isOverlapping(
        count: number,
        getLabel: (index: number) => string,
        getPosition: (index: number) => number,
        every: number,
    ) {
        let right = -Infinity

        for (let index = 0; index < count; index++) {
            if (index % every !== 0) {
                continue
            }

            const label = getLabel(index)
            const half = this.units.x(stringWidth(label, X_LABEL_FONT, this.textContext) / 2)
            const x = this.clampLabel(label, getPosition(index))
            const isOverlap = x - half < right

            right = x + half + this.units.x(X_LABEL_SPACING)

            if (isOverlap) {
                return true
            }
        }

        return false
    }
}