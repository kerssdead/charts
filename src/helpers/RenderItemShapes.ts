import type RenderItemBase from '@/types/interfaces/RenderItemBase'
import RenderItemArc from '@/types/RenderItemArc'
import RenderItemCells from '@/types/RenderItemCells'
import RenderItemField from '@/types/RenderItemField'
import RenderItemLeaderLine from '@/types/RenderItemLeaderLine'
import RenderItemLine from '@/types/RenderItemLine'
import RenderItemRectangle from '@/types/RenderItemRectangle'
import RenderItemText from '@/types/RenderItemText'

export function getRenderItemArc(shape: RenderItemBase): RenderItemArc {
    if (!(shape instanceof RenderItemArc)) {
        throw new TypeError('Expected an arc render item')
    }

    return shape
}

export function getRenderItemCells(shape: RenderItemBase): RenderItemCells {
    if (!(shape instanceof RenderItemCells)) {
        throw new TypeError('Expected a cell render item')
    }

    return shape
}

export function getRenderItemField(shape: RenderItemBase): RenderItemField {
    if (!(shape instanceof RenderItemField)) {
        throw new TypeError('Expected a field render item')
    }

    return shape
}

export function getRenderItemLine(shape: RenderItemBase): RenderItemLine {
    if (!(shape instanceof RenderItemLine)) {
        throw new TypeError('Expected a line render item')
    }

    return shape
}

export function getRenderItemLeaderLine(shape: RenderItemBase): RenderItemLeaderLine {
    if (!(shape instanceof RenderItemLeaderLine)) {
        throw new TypeError('Expected a leader line render item')
    }

    return shape
}

export function getRenderItemRectangle(shape: RenderItemBase): RenderItemRectangle {
    if (!(shape instanceof RenderItemRectangle)) {
        throw new TypeError('Expected a rectangle render item')
    }

    return shape
}

export function getRenderItemText(shape: RenderItemBase): RenderItemText {
    if (!(shape instanceof RenderItemText)) {
        throw new TypeError('Expected a text render item')
    }

    return shape
}