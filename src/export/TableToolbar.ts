import { button, div } from '@/export/TableElements'
import { Attribute, Events, TableClasses, Tag } from '@/static/Enums'
import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'

const COPY_FEEDBACK_DURATION = 1500

const copyResultTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()

export interface TableToolbarOptions {
    canFilter: boolean
    onFilter: (query: string) => void
    getText: () => string
    onSave: () => void
    texts?: Texts
}

const TableToolbar = {
    create(options: TableToolbarOptions): HTMLDivElement {
        const texts = options.texts ?? TextResources
        const toolbar = div(TableClasses.Toolbar)

        if (options.canFilter) {
            const filter = document.createElement(Tag.Input)

            filter.classList.add(TableClasses.Filter)
            filter.type = 'search'
            filter.placeholder = texts.filter
            filter.setAttribute(Attribute.AriaLabel, texts.filter)
            filter.addEventListener(Events.Input, () => {
                options.onFilter(filter.value)
            })

            toolbar.append(filter)
        }

        toolbar.append(
            button(texts.copy, copyButton => {
                void TableToolbar.copyText(copyButton, options.getText(), texts)
            }),
            button(texts.saveCsv, options.onSave),
        )

        return toolbar
    },

    async copyText(copyButton: HTMLElement, text: string, texts: Texts = TextResources): Promise<void> {
        try {
            await navigator.clipboard.writeText(text)

            TableToolbar.showCopyResult(copyButton, texts.copied, texts)
        } catch {
            TableToolbar.showCopyResult(copyButton, texts.copyFailed, texts)
        }
    },

    showCopyResult(copyButton: HTMLElement, result: string, texts: Texts = TextResources): void {
        copyButton.textContent = result

        clearTimeout(copyResultTimers.get(copyButton))
        copyResultTimers.set(
            copyButton,
            setTimeout(() => copyButton.textContent = texts.copy, COPY_FEEDBACK_DURATION),
        )
    },
}

export default TableToolbar