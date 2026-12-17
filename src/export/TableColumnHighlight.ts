import { Attribute, Events, TableClasses, Tag } from '@/static/Enums'

const TableColumnHighlight = {
    attach(table: HTMLElement): void {
        const highlight = document.createElement(Tag.Div)
        highlight.classList.add(TableClasses.ColumnHighlight)
        highlight.setAttribute(Attribute.AriaHidden, 'true')
        highlight.hidden = true

        let highlightedCell: HTMLElement | null = null

        const hide = () => {
            highlight.hidden = true
            highlightedCell = null
        }

        table.addEventListener(Events.PointerMove, event => {
            const cell = (event.target as HTMLElement).closest<HTMLElement>(`.${ TableClasses.Row } > div`)

            if (!cell) {
                hide()

                return
            }

            if (cell === highlightedCell) {
                return
            }

            highlightedCell = cell

            highlight.style.left = `${ String(cell.offsetLeft) }px`
            highlight.style.width = `${ String(cell.offsetWidth) }px`
            highlight.style.height = `${ String(table.scrollHeight) }px`
            highlight.hidden = false
        })

        table.addEventListener(Events.PointerLeave, hide)

        table.append(highlight)
    },
}

export default TableColumnHighlight