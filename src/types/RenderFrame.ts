import type { ThemePalette } from '@/Theme'
import type CanvasWindow from '@/types/CanvasWindow'

interface RenderFrame {
    window: CanvasWindow
    screen: CanvasWindow
    now: DOMHighResTimeStamp
    theme: ThemePalette
}

export default RenderFrame