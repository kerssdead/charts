import { hasMenu } from '@/charts/ChartDefinitions'
import Decomposition from '@/export/Decomposition'
import Export from '@/export/Export'
import type Queue from '@/render/Queue'
import MenuButton from '@/renderer/MenuButton'
import { ContextMenu } from '@/static/constants/Index'
import TextResources from '@/static/TextResources'
import type { ThemePalette } from '@/Theme'
import type ButtonOptions from '@/types/ButtonOptions'
import { DIVIDER } from '@/types/ButtonOptions'
import type ChartSettings from '@/types/ChartSettings'
import type { IsDisabled } from '@/types/ChartViewState'
import type Point from '@/types/Point'
import Modal from '@/ui/Modal'

export function isMenuEnabled(settings: ChartSettings): boolean {
    return !settings.disableInteractions && !settings.disableMenu && settings.charts.some(hasMenu)
}

export default class ChartMenu {
    ratio = 1

    button?: MenuButton

    private settings!: ChartSettings

    private buttons?: ButtonOptions[]

    private isDisabled!: IsDisabled

    private theme!: ThemePalette

    constructor(
        private readonly canvas: HTMLCanvasElement,
        private readonly queue: Queue,
        private readonly onOpen: (point: Point) => void,
        private readonly drawClean: () => void,
    ) {
    }

    apply(settings: ChartSettings, isDisabled: IsDisabled, theme: ThemePalette): void {
        this.settings = settings
        this.isDisabled = isDisabled
        this.theme = theme
        this.buttons = undefined

        if (!isMenuEnabled(settings)) {
            this.remove()
        } else if (!this.button) {
            this.button = new MenuButton()
            this.button.onClick = () => {
                const bounds = this.button?.bounds

                if (bounds) {
                    this.onOpen({ x: bounds.right, y: bounds.bottom })
                }
            }
        }
    }

    open(): boolean {
        const onClick = this.button?.onClick

        onClick?.()

        return !!onClick
    }

    remove(): void {
        this.button?.clear(this.queue)
        this.button = undefined
    }

    getButtons(): ButtonOptions[] {
        const { title, charts } = this.settings

        return this.buttons ??= [
            {
                text: TextResources.exportPNG,
                action: () => setTimeout(() => {
                    Export.asPng(this.canvas, {
                        ratio: this.ratio,
                        title,
                        exclude: this.button?.bounds,
                        prepare: this.drawClean,
                    })
                }, ContextMenu.fadeDuration),
            },
            {
                text: TextResources.exportCSV,
                action: () => {
                    Export.asCsv(charts, title)
                },
            },
            DIVIDER,
            {
                text: TextResources.decomposeToTable,
                action: () => {
                    new Modal(
                        Decomposition.fromCharts(
                            charts,
                            this.isDisabled,
                            () => {
                                Export.asCsv(charts, title)
                            },
                            this.settings.decimals,
                        ),
                        title || TextResources.dataAsTable,
                        this.theme.isDark,
                    ).open()
                },
            },
        ]
    }
}