import type { QueueAction } from '@/builders/QueueItemsBuilder'
import Formatter from '@/helpers/Formatter'
import { formatPercent } from '@/helpers/Percent'
import { stringWidth } from '@/helpers/Text'
import Units from '@/helpers/Units'
import type { ThemePalette } from '@/Theme'
import type Value from '@/types/base/Value'
import type ChartViewState from '@/types/ChartViewState'
import type Data from '@/types/interfaces/Data'
import type ItemData from '@/types/ItemData'
import type Panel from '@/types/Panel'
import { type PanelScroll } from '@/types/Panel'
import type Point from '@/types/Point'
import type ProcessSettings from '@/types/ProcessSettings'
import type ValueAxis from '@/types/ValueAxis'

const LINE_BREAK = /<br\s*\/?>/gi

export interface ProcessContext {
    state: ChartViewState
    panel?: Panel
    onChange?: () => void
}

interface RingSizing {
    radius: number
    innerRadiusRatio: number
}

export default abstract class ChartProcess<
    TData extends Data,
    TSettings extends ProcessSettings = ProcessSettings,
> {
    protected readonly units: Units

    protected readonly state: ChartViewState

    protected readonly panel: Panel | null

    protected readonly onChange?: () => void

    constructor(
        protected readonly data: TData,
        pixel: Point,
        protected readonly settings: TSettings,
        { state, panel, onChange }: ProcessContext,
    ) {
        this.units = new Units(pixel)
        this.state = state
        this.panel = panel ?? null
        this.onChange = onChange
    }

    protected get theme(): ThemePalette {
        return this.settings.theme
    }

    abstract getData(): QueueAction[]

    getFixedData(): QueueAction[] {
        return []
    }

    getScroll(): PanelScroll | null {
        return null
    }

    getValueAxis(): ValueAxis | null {
        return null
    }

    isEmpty(): boolean {
        return !this.data.values.some(value => {
            return !this.state.isDisabled(value) && value.value !== null && value.value > 0
        })
    }

    protected formatValue(value: number | Date | string): string {
        return Formatter.value(
            value,
            this.settings.valuePostfix,
            this.settings.decimals,
            this.settings.textContext?.locale,
        )
    }

    protected tooltip(...rows: (string | undefined)[]): string {
        return rows.filter(row => row).join('\n')
    }

    protected valueTooltip(item: Value, label: string | undefined, value: string): string {
        const data = item.data as ItemData | string | undefined
        const text = typeof data === 'string' ? data.replace(LINE_BREAK, '\n') : undefined

        return this.tooltip(label, text, value)
    }

    protected static getItemData(item: Value): ItemData | undefined {
        return typeof item.data === 'object' ? item.data : undefined
    }

    protected getFittingFontSize(text: string, availableWidth: number, maxFontSize: number): number {
        return Math.min(maxFontSize, availableWidth / stringWidth(text, 1, this.settings.textContext))
    }

    protected getFittingFontSizeInRing(
        text: string,
        ring: RingSizing,
        widthRatio: number,
        maxFontSize: number,
    ): number {
        const innerDiameter = ring.radius * ring.innerRadiusRatio * 2

        return this.getFittingFontSize(text, innerDiameter * widthRatio, maxFontSize)
    }

    protected percent(ratio: number): string {
        return formatPercent(ratio, 0, 1, this.settings.textContext?.locale)
    }

    protected share(value: number, ratio: number): string {
        return `${ this.formatValue(value) } (${ this.percent(ratio) })`
    }
}