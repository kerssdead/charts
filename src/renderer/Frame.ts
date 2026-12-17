import type Queue from '@/render/Queue'
import type { ThemePalette } from '@/Theme'
import type CanvasWindow from '@/types/CanvasWindow'
import type Point from '@/types/Point'
import type PointerContext from '@/types/PointerContext'

interface Frame {
    queue: Queue
    window: CanvasWindow
    screen: CanvasWindow
    mouse: Point | null
    context: PointerContext | null
    now: DOMHighResTimeStamp
    theme: ThemePalette
    isInstant: boolean
}

export default Frame