import { button, div } from '@/export/TableElements'
import { Attribute, Events, TableClasses, Tag } from '@/static/Enums'
import TextResources from '@/static/TextResources'

const COPY_FEEDBACK_DURATION = 1500

const copyResultTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()

export interface TableToolbarOptions {
    canFilter: boolean
    onFilter: (query: string) => void
    getText: () => string
    onSave: () => void
}

const TableToolbar = {
    create(options: TableToolbarOptions): HTMLDivElement {
        const toolbar = div(TableClasses.Toolbar)

        if (options.canFilter) {
            const filter = document.createElement(Tag.Input)

            filter.classList.add(TableClasses.Filter)
            filter.type = 'search'
            filter.placeholder = TextResources.filter
            filter.setAttribute(Attribute.AriaLabel, TextResources.filter)
            filter.addEventListener(Events.Input, () => {
                options.onFilter(filter.value)
            })

            toolbar.append(filter)
        }

        toolbar.append(
            button(TextResources.copy, copyButton => {
                void TableToolbar.copyText(copyButton, options.getText())
            }),
            button(TextResources.saveCsv, options.onSave),
        )

        return toolbar
    },

    async copyText(copyButton: HTMLElement, text: string): Promise<void> {
        try {
            await navigator.clipboard.writeText(text)

            TableToolbar.showCopyResult(copyButton, TextResources.copied)
        } catch {
            TableToolbar.showCopyResult(copyButton, TextResources.copyFailed)
        }
    },

    showCopyResult(copyButton: HTMLElement, result: string): void {
        copyButton.textContent = result

        clearTimeout(copyResultTimers.get(copyButton))
        copyResultTimers.set(
            copyButton,
            setTimeout(() => copyButton.textContent = TextResources.copy, COPY_FEEDBACK_DURATION),
        )
    },
}

export default TableToolbar