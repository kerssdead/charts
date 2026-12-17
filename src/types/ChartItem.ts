import type { ChartType } from '@/static/Enums'
import type Data from '@/types/interfaces/Data'

export default interface ChartItem {
    type: ChartType
    data: Data
    title?: string
}