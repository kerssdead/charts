import type { QueueAction } from '@/builders/QueueItemsBuilder'
import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { createProcess } from '@/charts/ChartDefinitions'
import type ViewState from '@/charts/ViewState'
import Rectangle from '@/helpers/Rectangle'
import type ChartProcess from '@/render/ChartProcess'
import type Queue from '@/render/Queue'
import type Layout from '@/renderer/Layout'
import { Layer } from '@/static/constants/Index'
import { ItemFlag as f } from '@/static/ItemFlag'
import type { ThemePalette } from '@/Theme'
import type CanvasWindow from '@/types/CanvasWindow'
import type ChartSettings from '@/types/ChartSettings'
import type Data from '@/types/interfaces/Data'
import type Panel from '@/types/Panel'
import type Point from '@/types/Point'
import RenderItem from '@/types/RenderItem'
import RenderItemScrollbar from '@/types/RenderItemScrollbar'
import type ScrollDrag from '@/types/ScrollDrag'

export interface PanelBuildRequest {
    settings: ChartSettings
    viewState: ViewState
    isInitialized: boolean
    onChange: () => void
    theme: ThemePalette
}

type PanelBuild = PanelBuildRequest & {
    previousPanels: Panel[]
}

interface PanelData {
    fixed: QueueAction[]
    content: QueueAction[]
}

export default class ChartPanels {
    list: Panel[] = []

    constructor(private readonly queue: Queue, private readonly layout: Layout) {
    }

    get canScroll(): boolean {
        return this.list.some(panel => panel.canScroll)
    }

    clear(): void {
        this.list = []
    }

    build(request: PanelBuildRequest): void {
        const build = { ...request, previousPanels: this.list }

        this.list = this.layout.getPanels(request.settings.charts, request.settings.columns)
        this.list.forEach((panel, index) => {
            this.buildPanel(panel, index, build)
        })

        this.add([this.layout.getTitle()], build)
    }

    animate(timestamp: DOMHighResTimeStamp, window: CanvasWindow): boolean {
        let isAnimating = false

        for (const panel of this.list) {
            isAnimating = panel.animateScroll(timestamp) || isAnimating

            panel.update(window)
        }

        return isAnimating
    }

    scrollBy(point: Point, delta: number): boolean | null {
        const panel = this.getScrollablePanel(point)

        return panel ? panel.glideBy(delta) : null
    }

    getScrollDrag(point: Point): ScrollDrag | null {
        return this.getScrollablePanel(point)?.getDrag(point) ?? null
    }

    private getScrollablePanel(point: Point) {
        return this.list.find(panel => panel.canScroll && Rectangle.contains(panel.window, point))
    }

    private buildPanel(panel: Panel, index: number, build: PanelBuild) {
        const chart = build.settings.charts[index]
        const pixel = panel.pixel(this.layout.window)
        const process = createProcess(
            chart,
            pixel,
            { ...build.settings, theme: build.theme },
            { state: build.viewState.getChartState(index), onChange: build.onChange },
        )

        panel.valueAxis = process.getValueAxis()
        panel.onContentChange = build.onChange

        panel.scroll = process.getScroll()
        panel.keepScroll(build.previousPanels[index])
        const viewport = panel.getViewport()

        panel.setContentWindow(viewport)

        const title = panel.window.height > 0
            ? this.layout.getPanelTitle(chart.title, pixel, panel)
            : QueueItemsBuilder.empty
        const empty = panel.window.height > 0 ? this.layout.getEmpty(pixel) : QueueItemsBuilder.empty
        const data = this.getPanelData(process, title, empty, viewport)
        const fixed = this.add(data.fixed, build)
        const content = this.add(data.content, build)

        for (const item of content) {
            item.set(f.Scrollable, (panel.scroll !== null))
        }

        ChartPanels.attachItems([...fixed, ...content], panel, build.settings.charts.length > 1 ? index : null)

        if (panel.scroll) {
            this.queue.add([ChartPanels.getScrollbar(panel)])
        }
    }

    private getPanelData(
        process: ChartProcess<Data>,
        title: QueueAction,
        empty: QueueAction,
        viewport: ReturnType<Panel['getViewport']>,
    ): PanelData {
        if (process.isEmpty()) {
            return { fixed: [title], content: [empty] }
        }

        return { fixed: [...process.getFixedData(), title], content: process.getData(viewport ?? undefined) }
    }

    private add(actions: QueueAction[], build: PanelBuild) {
        const items = QueueItemsBuilder.build(
            actions,
            build.isInitialized || build.settings.staticMode,
            build.settings.textContext,
        )

        this.queue.add(items)

        return items
    }

    private static attachItems(items: RenderItem[], panel: Panel, keyIndex: number | null) {
        for (const item of items) {
            if (!item.is(f.Fixed)) {
                item.panel = panel
            }

            if ((keyIndex !== null)) {
                item.key &&= `${ String(keyIndex) }-${ item.key }`
                item.hoverGroup &&= `${ String(keyIndex) }-${ item.hoverGroup }`
            }
        }
    }

    private static getScrollbar(panel: Panel) {
        const item = new RenderItem(new RenderItemScrollbar(panel))

        item.set(f.Fixed, true)
        item.layer = Layer.Scrollbar

        return item
    }
}