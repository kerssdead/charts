import noop from '@/helpers/Noop'
import type RenderingBackend from '@/render/RenderingBackend'
import type { RenderFrame } from '@/render/RenderingBackend'
import type RenderItem from '@/types/RenderItem'

export interface RecordedItem {
    key: string | null
    layer: number
    fill: string | undefined
    stroke: string | undefined
    alpha: number
    visibility: number
    isRenderable: boolean
    clip: unknown
    geometry: unknown
    text: string | undefined
    url: string | undefined
}

export interface RecordedFrame {
    version: number
    ratio: number
    items: RecordedItem[]
}

export default class RecordingBackend implements RenderingBackend {
    readonly frames: RecordedFrame[] = []

    render(frame: RenderFrame, _canReuseLayers: boolean): void {
        this.frames.push({
            version: frame.version,
            ratio: frame.ratio,
            items: frame.items.map(item => RecordingBackend.capture(item)),
        })
    }

    invalidate(): void {
        noop()
    }

    release(): void {
        noop()
    }

    destroy(): void {
        noop()
    }

    private static capture(item: RenderItem): RecordedItem {
        const shape = item.shape as {
            canvas?: unknown
            absolute?: unknown
            box?: unknown
            value?: string
            url?: string
        }

        return {
            key: item.key,
            layer: item.layer,
            fill: item.fill,
            stroke: item.stroke ?? item.fill,
            alpha: item.animation.alpha,
            visibility: item.animation.visibility,
            isRenderable: item.isRenderable,
            clip: RecordingBackend.clone(item.renderClip),
            geometry: RecordingBackend.clone(shape.canvas ?? shape.absolute ?? shape.box),
            text: shape.value,
            url: shape.url,
        }
    }

    private static clone(value: unknown): unknown {
        if (Array.isArray(value)) {
            return value.map(item => RecordingBackend.clone(item))
        }

        if (ArrayBuffer.isView(value)) {
            return Array.from(
                value as unknown as ArrayLike<number>,
            )
        }

        if (value && typeof value === 'object') {
            return Object.fromEntries(Object.entries(value).map(([key, item]) => [
                key,
                RecordingBackend.clone(item),
            ]))
        }

        return value
    }
}