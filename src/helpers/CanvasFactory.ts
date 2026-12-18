import fail from '@/helpers/Errors'
import Styles from '@/static/constants/Styles'
import { AriaRole, Attribute, ErrorType, Tag } from '@/static/Enums'

export type CanvasFactory = (width: number, height: number) => HTMLCanvasElement

export function getCanvasFactory(): CanvasFactory {
    return createDefaultCanvas
}

export function getContext(canvas: HTMLCanvasElement, willReadFrequently = false): CanvasRenderingContext2D {
    return canvas.getContext('2d', { willReadFrequently })
           ?? canvas.getContext('2d')
           ?? fail(ErrorType.NullContext)
}

export function createCanvas(width = 0, height = 0): HTMLCanvasElement {
    return createDefaultCanvas(width, height)
}

export function createDefaultCanvas(width = 0, height = 0): HTMLCanvasElement {
    const canvas = document.createElement(Tag.Canvas)

    canvas.width = width
    canvas.height = height

    canvas.style.display = Styles.Display.Block

    canvas.setAttribute(Attribute.Role, AriaRole.Img)

    return canvas
}