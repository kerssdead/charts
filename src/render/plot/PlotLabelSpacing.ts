import { clamp } from '@/helpers/Geometry'
import { scientific, short, stringWidth } from '@/helpers/Text'
import type TextContext from '@/helpers/TextContext'
import { truncate } from '@/helpers/TextFit'
import type Units from '@/helpers/Units'
import { AXIS_LABEL_FONT, X_LABEL_FONT, X_LABEL_SPACING } from '@/render/plot/PlotConstants'
import { COORDS_MAX_X } from '@/static/constants/Index'

interface IndexedLabels {
    count: number
    getLabel: (index: number) => string
    getPosition: (index: number) => number
    getWidth?: (index: number) => number
}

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
            {
                count: labels.length,
                getLabel: index => labels[index],
                getPosition: index => positions[index],
            },
            1,
        ))
                       ?? variants[variants.length - 1]
        const every = this.getLabelStep(labels, positions, 1)

        return labels.map((label, i) => i % every === 0 ? label : '')
    }

    getLabelStep(labels: string[], positions: number[], from: number): number {
        return this.getIndexedLabelStep({
            count: labels.length,
            getLabel: index => labels[index],
            getPosition: index => positions[index],
        }, from)
    }

    getIndexedLabelStep(labels: IndexedLabels, from: number): number {
        let every = Math.max(1, from)

        while (every < labels.count && this.isOverlapping(labels, every)) {
            every++
        }

        return every
    }

    fitsInPlot(text: string, x: number): boolean {
        const half = this.units.x(stringWidth(text, X_LABEL_FONT, this.textContext) / 2)

        return x - half >= this.leftBoundary && x + half <= this.plotRight
    }

    fitInPlot(text: string, textWidth?: number): string {
        const width = this.units.toPxX(this.plotRight - this.leftBoundary)

        if (width < stringWidth('…', X_LABEL_FONT, this.textContext)) {
            return ''
        }

        if (textWidth !== undefined && textWidth <= width) {
            return text
        }

        return truncate(text, width, X_LABEL_FONT, this.textContext)
    }

    clampLabel(text: string, x: number, textWidth?: number): number {
        const half = this.units.x((textWidth ?? stringWidth(text, X_LABEL_FONT, this.textContext)) / 2)

        return clamp(x, this.leftBoundary + half, COORDS_MAX_X - half)
    }

    clampLeftLabel(text: string, x: number): { text: string; x: number } {
        const right = clamp(x, 0, COORDS_MAX_X)
        const width = this.units.toPxX(right)

        return { text: truncate(text, width, AXIS_LABEL_FONT, this.textContext), x: right }
    }

    private isOverlapping(labels: IndexedLabels, every: number) {
        let right = -Infinity

        for (let index = 0; index < labels.count; index++) {
            if (index % every !== 0) {
                continue
            }

            const label = labels.getLabel(index)
            const width = labels.getWidth?.(index) ?? stringWidth(label, X_LABEL_FONT, this.textContext)
            const half = this.units.x(width / 2)
            const x = this.clampLabel(label, labels.getPosition(index), width)
            const isOverlap = x - half < right

            right = x + half + this.units.x(X_LABEL_SPACING)

            if (isOverlap) {
                return true
            }
        }

        return false
    }
}