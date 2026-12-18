import type RenderItem from '@/types/RenderItem'
import type Span from '@/types/Span'

export interface RenderFrame {
    readonly items: readonly RenderItem[]
    readonly screenWidth: number
    readonly screenHeight: number
    readonly version: number
    readonly ratio: number
    readonly changed: Span | null
    readonly hoveredGroups: ReadonlySet<string>
    readonly isAnimating: boolean
}

export default interface RenderingBackend {
    render(frame: RenderFrame, canReuseLayers: boolean): void
    invalidate(): void
    release(): void
    destroy(): void
}