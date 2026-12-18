import { appearScale } from '@/animation/Animations'
import { floatingPanelHighlight } from '@/helpers/FloatingStyle'
import { escapeHtml } from '@/helpers/Text'
import FloatingElement from '@/renderer/FloatingElement'
import { DEFAULT_LINE_WIDTH, Tooltip } from '@/static/constants/Index'
import { SYSTEM_FONT_FAMILY } from '@/static/Typography'
import type { ThemePalette } from '@/Theme'
import type ItemData from '@/types/ItemData'
import type Point from '@/types/Point'

const PLACEHOLDER = /\$\{\s*([^}\s]+)\s*}/g

const TEXT_STYLES = new WeakMap<ThemePalette, Map<string, string>>()

export default class CustomTooltip {
    private floating: FloatingElement | null = null

    private html: string | null = null

    constructor(private readonly canvas: HTMLCanvasElement) {
    }

    static fromTemplate(templateId: string): ((data: ItemData) => string) | null {
        const template = document.getElementById(templateId)

        if (!(template instanceof HTMLTemplateElement)) {
            return null
        }

        let last: { data: ItemData; html: string } | null = null

        return data => {
            if (last?.data !== data) {
                last = {
                    data,
                    html: template.innerHTML.replace(PLACEHOLDER, (_, key: string) => escapeHtml(data[key])),
                }
            }

            return last.html
        }
    }

    static fromText(text: string, theme: ThemePalette, fontFamily = SYSTEM_FONT_FAMILY): string {
        let styles = TEXT_STYLES.get(theme)

        if (!styles) {
            styles = new Map()
            TEXT_STYLES.set(theme, styles)
        }

        let style = styles.get(fontFamily)

        if (style === undefined) {
            style = `padding: ${ String(Tooltip.padding) }px;
                       border: ${ String(DEFAULT_LINE_WIDTH) }px solid ${ theme.dropdownBorder };
                       border-radius: ${ String(Tooltip.radius) }px;
                       background: ${ theme.background };
                       box-shadow: ${ floatingPanelHighlight(theme.isDark) };
                       color: ${ theme.text };
                       font: ${ String(Tooltip.fontSize) }px/${ String(Tooltip.rowHeight) }px ${ fontFamily };
                       box-sizing: border-box;
                       user-select: none;
                       white-space: pre-wrap;
                       overflow-wrap: anywhere`

            styles.set(fontFamily, style)
        }

        return `<div style="${ style }">${ escapeHtml(text) }</div>`
    }

    show(html: string, point: Point): void {
        if (!this.floating) {
            const floating = new FloatingElement(this.canvas, Tooltip.offset)

            floating.element.setAttribute('role', 'tooltip')
            floating.element.style.pointerEvents = 'none'
            floating.element.style.transformOrigin = 'center'

            this.floating = floating
            this.html = null
        }

        if (html !== this.html) {
            this.floating.setHtml(html)
            this.html = html
        }

        this.floating.show(point)
    }

    setAppearProgress(progress: number): void {
        if (!this.floating) {
            return
        }

        const { style } = this.floating.element
        const opacity = String(progress)
        const transform = `scale(${ String(appearScale(progress)) })`

        if (style.opacity !== opacity) {
            style.opacity = opacity
        }

        if (style.transform !== transform) {
            style.transform = transform
        }
    }

    hide(): void {
        this.floating?.remove()
        this.floating = null
        this.html = null
    }
}