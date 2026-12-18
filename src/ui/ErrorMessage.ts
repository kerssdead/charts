import Styles from '@/static/constants/Styles'
import { Tag } from '@/static/Enums'
import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'

export function createErrorMessage(texts: Texts = TextResources): HTMLDivElement {
    const message = document.createElement(Tag.Div)

    message.textContent = texts.somethingWentWrong
    message.style.display = Styles.Display.Flex
    message.style.alignItems = Styles.AlignItems.Center
    message.style.justifyContent = Styles.JustifyContent.Center
    message.style.width = Styles.Size.Full
    message.style.height = Styles.Size.Full

    return message
}