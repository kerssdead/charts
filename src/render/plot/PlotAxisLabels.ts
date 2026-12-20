import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { maxOf } from '@/helpers/Collections'
import { stringWidth } from '@/helpers/Text'
import type TextContext from '@/helpers/TextContext'
import type Units from '@/helpers/Units'
import {
    AXIS_LABEL_FONT,
    LEFT_GAP,
    TOP_BASELINE_GAP,
    X_LABEL_FONT,
    X_LABEL_SPACING,
    Y_LABEL_HEIGHT,
} from '@/render/plot/PlotConstants'
import PlotLabelSpacing from '@/render/plot/PlotLabelSpacing'
import type PlotLayout from '@/render/plot/PlotLayout'
import type PlotSection from '@/render/plot/PlotSection'
import type PlotSeriesGroups from '@/render/plot/PlotSeriesGroups'
import { COORDS_MAX_X } from '@/static/constants/Index'
import { TextAlignment, TextBaseline } from '@/static/Enums'
import type PlotData from '@/types/data/PlotData'
import type Point from '@/types/Point'

interface CategoryLabelWidths {
    widest: number
    widths: Float64Array<ArrayBuffer>
    measurementVersion: number
}

const widestCategoryLabelWidths = new WeakMap<PlotData, WeakMap<TextContext, CategoryLabelWidths>>()

export default class PlotAxisLabels {
    private readonly labelSpacing: PlotLabelSpacing

    constructor(
        private readonly data: PlotData,
        private readonly units: Units,
        private readonly layout: PlotLayout,
        private readonly seriesGroups: PlotSeriesGroups,
    ) {
        this.labelSpacing = new PlotLabelSpacing(
            units,
            layout.margin.left + units.x(X_LABEL_SPACING * 2),
            COORDS_MAX_X - layout.margin.right,
            layout.textContext,
        )
    }

    addItems(items: QueueItemsBuilder): void {
        if (this.seriesGroups.rendersBars) {
            this.addHorizontalLabels(items)
        }

        if (!this.seriesGroups.isHorizontal) {
            this.addVerticalLabels(items)
        }
    }

    private addHorizontalLabels(items: QueueItemsBuilder) {
        const { layout } = this
        const section = layout.horizontal
        const { band, categoryScale, valueScale } = section
        const xValues = valueScale.values
        const positions = xValues.map(value => valueScale.getCoordinate(value))

        this.labelSpacing.getValueLabels(xValues, positions, this.data.shortLabels).forEach((label, i) => {
            if (label) {
                const key = `x-label-${ String(xValues[i]) }`

                this.bottomLabel(items, label, { x: positions[i], y: band.bottom }, key)
            }
        })

        const labelDistance = this.units.toPxY(categoryScale.minLabelDistance)
        const every = Math.max(1, Math.ceil(Y_LABEL_HEIGHT / labelDistance))

        if (layout.margin.left < COORDS_MAX_X - layout.margin.right) {
            layout.getCategoryLabels(section).forEach((category, i) => {
                if (i % every === 0) {
                    const key = `y-category-${ String(i) }`

                    this.leftLabel(items, category, categoryScale.getLabelCoordinate(i), key)
                }
            })
        }
    }

    private addVerticalLabels(items: QueueItemsBuilder) {
        const { layout } = this
        const section = layout.vertical
        const { band, categoryScale, valueScale } = section

        for (const value of valueScale.values) {
            this.leftLabel(
                items,
                layout.formatValueLabel(value),
                valueScale.getCoordinate(value),
                `y-label-${ String(value) }`,
            ).axisValue(value)
        }

        const categories = categoryScale.isContinuous ? this.getBottomCategories(section) : null
        const labels = categories?.map(category => category.label)
        const labelCount = labels?.length ?? categoryScale.labelValues.length
        const getLabel = labels
            ? (index: number) => labels[index]
            : (index: number) => layout.formatX(categoryScale.labelValues[index])
        const positionAt = categories
            ? (index: number) => categories[index].position
            : (index: number) => categoryScale.getLabelCoordinate(index)

        const labelDistance = this.units.toPxX(categoryScale.minLabelDistance)
        const categoryWidths = categories ? undefined : this.getWidestCategoryLabelWidth(labelCount, getLabel)
        const widest = categories
            ? maxOf(labels ?? [], label => stringWidth(label, X_LABEL_FONT, layout.textContext))
            : categoryWidths?.widest ?? -Infinity
        const every = this.labelSpacing.getIndexedLabelStep(
            {
                count: labelCount,
                getLabel,
                getPosition: positionAt,
                getWidth: categoryWidths ? index => categoryWidths.widths[index] : undefined,
            },
            Math.ceil((widest + X_LABEL_SPACING) / labelDistance),
        )

        for (let index = 0; index < labelCount; index++) {
            if (index % every !== 0) {
                continue
            }

            const label = getLabel(index)
            const categoryIndex = categories?.[index].index ?? index
            const position = positionAt(index)
            const text = categoryScale.isContinuous
                ? label
                : this.labelSpacing.fitInPlot(label, categoryWidths?.widths[index])

            if (text) {
                const key = `x-category-${ String(categoryIndex) }`

                this.bottomLabel(items, text, { x: position, y: band.bottom }, key)
            }
        }
    }

    private getWidestCategoryLabelWidth(count: number, getLabel: (index: number) => string): CategoryLabelWidths {
        const textContext = this.layout.textContext

        if (textContext) {
            const cached = widestCategoryLabelWidths.get(this.data)?.get(textContext)

            if (cached?.measurementVersion === textContext.measurementsVersion) {
                return cached
            }
        }

        let widest = -Infinity
        const widths = new Float64Array(count)

        for (let index = 0; index < count; index++) {
            const width = stringWidth(getLabel(index), X_LABEL_FONT, textContext)

            widths[index] = width
            widest = Math.max(widest, width)
        }

        const categoryWidths = {
            widest,
            widths,
            measurementVersion: textContext?.measurementsVersion ?? 0,
        }

        if (textContext) {
            let contexts = widestCategoryLabelWidths.get(this.data)

            if (!contexts) {
                contexts = new WeakMap()
                widestCategoryLabelWidths.set(this.data, contexts)
            }

            contexts.set(textContext, categoryWidths)
        }

        return categoryWidths
    }

    private getBottomCategories(section: PlotSection) {
        const { categoryScale } = section

        const categories = this.layout.getCategoryLabels(section).map((label, index) => {
            return { label, index, position: categoryScale.getLabelCoordinate(index) }
        })

        if (!categoryScale.isContinuous) {
            return categories
        }

        return categories.filter(({ label, position }) => this.labelSpacing.fitsInPlot(label, position))
    }

    private leftLabel(items: QueueItemsBuilder, text: string, y: number, key: string) {
        const label = this.labelSpacing.clampLeftLabel(text, this.layout.margin.left - this.units.x(LEFT_GAP))

        return items.text(label.text)
            .position(label.x, y)
            .size(AXIS_LABEL_FONT)
            .align(TextAlignment.Right)
            .key(key)
    }

    private bottomLabel(items: QueueItemsBuilder, text: string, { x, y }: Point, key: string) {
        return items.text(text)
            .position(this.labelSpacing.clampLabel(text, x), y + this.units.y(TOP_BASELINE_GAP))
            .align(TextAlignment.Center)
            .baseline(TextBaseline.Top)
            .size(X_LABEL_FONT)
            .key(key)
    }
}