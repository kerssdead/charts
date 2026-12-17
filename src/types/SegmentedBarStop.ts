import { parseNumber } from '@/helpers/Numbers'
import Sector from '@/types/Sector'

class SegmentedBarStop extends Sector {
    isPercent: boolean

    constructor(obj: object = {}, numberLocale?: string) {
        super(obj)

        const text = String(this.value).trim()

        this.isPercent = text.endsWith('%')

        if (this.isPercent) {
            this.value = parseNumber(text.slice(0, -1), numberLocale)
        }
    }
}

export default SegmentedBarStop