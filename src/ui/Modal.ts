import { Attribute, Icon, Tag } from '@/static/Enums'
import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'
import { SYSTEM_FONT_FAMILY } from '@/static/Typography'

const enum ModalClasses {
    Modal = 'o-modal',

    Title = 'o-modal-title',

    Close = 'o-modal-close',

    Header = 'o-modal-header',

    Content = 'o-modal-content',

    Dark = 'o-dark',
}

let titleCount = 0

interface ModalOptions {
    fontFamily?: string
    texts?: Texts
}

class Modal {
    private readonly modal: HTMLDialogElement

    private isClosed = false

    private readonly texts: Texts

    constructor(
        content?: HTMLElement,
        title?: string,
        isDark = false,
        options: ModalOptions = {},
    ) {
        const { fontFamily = SYSTEM_FONT_FAMILY, texts = TextResources } = options

        this.texts = texts
        this.modal = document.createElement(Tag.Dialog)

        this.modal.classList.add(ModalClasses.Modal)
        this.modal.style.fontFamily = fontFamily

        if (isDark) {
            this.modal.classList.add(ModalClasses.Dark)
        }

        this.modal.oncancel = () => {
            this.close()
        }

        document.body.appendChild(this.modal)

        this.setHeader(title)

        this.setContent(content)
    }

    open(): void {
        this.modal.showModal()
    }

    close(): void {
        if (this.isClosed) {
            return
        }

        this.isClosed = true

        this.modal.close()

        this.modal.remove()
    }

    private setHeader(title: string | undefined) {
        const titleSpan = document.createElement(Tag.Span)

        titleSpan.classList.add(ModalClasses.Title)
        titleSpan.textContent = title ?? ''

        if (title) {
            titleSpan.id = `${ ModalClasses.Title }-${ String(++titleCount) }`
            this.modal.setAttribute(Attribute.AriaLabelledBy, titleSpan.id)
        }

        const closeButton = document.createElement(Tag.Button)

        closeButton.classList.add(ModalClasses.Close)
        closeButton.textContent = Icon.Close
        closeButton.setAttribute(Attribute.AriaLabel, this.texts.close)

        const header = document.createElement(Tag.Div)

        header.classList.add(ModalClasses.Header)

        header.appendChild(titleSpan)
        header.appendChild(closeButton)

        this.modal.appendChild(header)

        closeButton.onclick = () => {
            this.close()
        }
    }

    private setContent(content: HTMLElement | undefined) {
        const container = document.createElement(Tag.Div)

        container.classList.add(ModalClasses.Content)

        if (content !== undefined) {
            container.appendChild(content)
        }

        this.modal.appendChild(container)
    }
}

export default Modal