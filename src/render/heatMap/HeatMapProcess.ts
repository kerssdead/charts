import type { QueueAction } from '@/builders/QueueItemsBuilder'
import type QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import ChartProcess from '@/render/ChartProcess'
import { getAxisAction } from '@/render/heatMap/HeatMapAxisItems'
import HeatMapCellItems from '@/render/heatMap/HeatMapCellItems'
import { AXIS_FONT } from '@/render/heatMap/HeatMapConstants'
import type { Field } from '@/render/heatMap/HeatMapField'
import { getField } from '@/render/heatMap/HeatMapField'
import HeatMapFieldItem from '@/render/heatMap/HeatMapFieldItem'
import type { Grid } from '@/render/heatMap/HeatMapGrid'
import { getExtent, getGrid } from '@/render/heatMap/HeatMapGrid'
import { getImageExtent } from '@/render/heatMap/HeatMapImage'
import type { Extent } from '@/render/heatMap/HeatMapLayout'
import * as HeatMapLayout from '@/render/heatMap/HeatMapLayout'
import { createColors, createLut, createRamp } from '@/render/heatMap/HeatMapRamp'
import { getScaleAction } from '@/render/heatMap/HeatMapScaleItems'
import { AnimationTiming, COORDS_MAX_X, COORDS_MAX_Y } from '@/static/constants/Index'
import type HeatMapData from '@/types/data/HeatMapData'
import { isPointData } from '@/types/data/HeatMapData'
import type RectangleDimensions from '@/types/RectangleDimensions'

interface Layout {
    area: RectangleDimensions
    xEdges: number[]
    yEdges: number[]
}

interface ContentDimensions {
    columns: number
    rows: number
    extent: Extent | null
}

type Content = { kind: 'field'; data: Field } | { kind: 'grid'; data: Grid }

export default class HeatMapProcess extends ChartProcess<HeatMapData> {
    private readonly ramp = createRamp(this.data, '#00000000')

    private readonly colors = createColors(this.ramp)

    private readonly lut = createLut(this.colors)

    private readonly cellItems = new HeatMapCellItems({
        units: this.units,
        colors: this.colors,
        textColor: this.theme.text,
        textContext: this.settings.textContext,
        hasImage: !!this.data.image,
        formatValue: value => this.formatValue(value),
        tooltip: (...rows) => this.tooltip(...rows),
    })

    private readonly fieldItem = new HeatMapFieldItem({
        units: this.units,
        lut: this.lut,
        isAlive: this.data.alive,
        formatValue: value => this.formatValue(value),
        tooltip: (...rows) => this.tooltip(...rows),
    })

    isEmpty(): boolean {
        return this.data.values.length === 0
    }

    getData(): QueueAction[] {
        const imageExtent = this.getImageExtent()

        if (this.isWaitingForImage(imageExtent)) {
            return []
        }

        const content = this.getContent(imageExtent)
        const { min, max } = content.data
        const height = this.units.toPxY(COORDS_MAX_Y)
        const layout = this.getLayout(content.data, height)
        const actions = content.kind === 'field'
            ? [this.fieldItem.getAction(content.data, layout.area)]
            : this.cellItems.getActions(content.data, layout)

        if (this.data.image) {
            actions.unshift(this.getImageAction(this.data.image, layout.area))
        }

        if (this.hasAxes) {
            actions.push(getAxisAction(this.data, {
                units: this.units,
                textContext: this.settings.textContext,
                ...layout,
            }))
        }

        actions.push(getScaleAction({
            units: this.units,
            area: layout.area,
            height,
            minText: this.formatValue(min),
            maxText: this.formatValue(max),
            lut: this.lut,
        }))

        return actions
    }

    private get hasAxes() {
        return !isPointData(this.data) && !this.data.disableAxes
    }

    private isWaitingForImage(imageExtent: Extent | null) {
        return !!this.data.image && !imageExtent && !getExtent(this.data)
    }

    private getContent(imageExtent: Extent | null): Content {
        if (this.data.smooth) {
            return { kind: 'field', data: getField(this.data, imageExtent) }
        }

        return { kind: 'grid', data: getGrid(this.data, imageExtent) }
    }

    private getLayout({ columns, rows, extent }: ContentDimensions, height: number): Layout {
        const margins = HeatMapLayout.getMargins(
            this.hasAxes ? { ...this.data, font: AXIS_FONT } : null,
            this.settings.textContext,
        )
        const bounds = HeatMapLayout.getBounds(this.units.toPxX(COORDS_MAX_X), height, margins)
        const area = HeatMapLayout.getArea(bounds, extent)

        return {
            area,
            xEdges: HeatMapLayout.getEdges(columns, area.x, area.width),
            yEdges: HeatMapLayout.getEdges(rows, area.y, area.height),
        }
    }

    private getImageExtent() {
        const { image } = this.data

        if (!image || !this.settings.imageResources) {
            return null
        }

        return getImageExtent({
            url: image,
            crossOrigin: this.settings.imageCrossOrigin,
            owner: this.state,
            onLoad: this.onChange,
            resources: this.settings.imageResources,
        })
    }

    private getImageAction(url: string, area: RectangleDimensions): QueueAction {
        const box = HeatMapLayout.toUnits(this.units, area)

        return (items: QueueItemsBuilder) => {
            items.image(url)
                .box(box.x, box.y, box.width, box.height)
                .crossOrigin(this.settings.imageCrossOrigin)
                .init(AnimationTiming.heatMapInit, 0, true)
                .key('heat-image')
        }
    }
}