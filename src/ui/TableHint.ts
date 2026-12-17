import { Attribute, Tag } from '@/static/Enums'
import TextResources from '@/static/TextResources'

let hintCount = 0

export default class TableHint {
    private readonly element: HTMLElement

    constructor(parent: HTMLElement, private readonly canvas: HTMLCanvasElement) {
        this.element = document.createElement(Tag.Span)
        this.element.id = `o-table-hint-${ String(++hintCount) }`

        Object.assign(this.element.style, {
            position: 'absolute',
            width: '1px',
            height: '1px',
            overflow: 'hidden',
            clip: 'rect(0 0 0 0)',
            whiteSpace: 'nowrap',
        })

        parent.append(this.element)
    }

    apply(isAvailable: boolean): void {
        if (isAvailable) {
            this.element.textContent = TextResources.decomposeToTable
            this.canvas.setAttribute(Attribute.AriaDescribedBy, this.element.id)
        } else {
            this.element.textContent = ''
            this.canvas.removeAttribute(Attribute.AriaDescribedBy)
        }
    }

    remove(): void {
        this.element.remove()
    }
}