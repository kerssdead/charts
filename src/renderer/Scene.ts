import type Legend from '@/legend/Legend'
import type Queue from '@/render/Queue'
import ChartPanels from '@/renderer/ChartPanels'
import Layout from '@/renderer/Layout'
import type RendererTheme from '@/renderer/RendererTheme'
import type ChartSettings from '@/types/ChartSettings'

export default class Scene {
    readonly layout = new Layout()

    readonly panels: ChartPanels

    settings!: ChartSettings

    legend?: Legend

    constructor(readonly queue: Queue, readonly theme: RendererTheme) {
        this.panels = new ChartPanels(queue, this.layout)
    }
}