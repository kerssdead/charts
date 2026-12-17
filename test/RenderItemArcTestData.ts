import CanvasWindow from '@/types/CanvasWindow'
import RenderItemArc from '@/types/RenderItemArc'

export const WINDOW = new CanvasWindow(5000, 5000)

export const arc = () => {
    const result = new RenderItemArc()

    result.absolute = { x: 2500, y: 2500 }
    result.radius = 500

    return result
}