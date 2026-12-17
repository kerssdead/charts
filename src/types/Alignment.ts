import { HorizontalAlignment, VerticalAlignment } from '@/static/Enums'

interface Alignment {
    x: HorizontalAlignment
    y: VerticalAlignment
}

export const DEFAULT_ALIGNMENT: Alignment = {
    x: HorizontalAlignment.Center,
    y: VerticalAlignment.Center,
}

export default Alignment