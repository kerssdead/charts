import type Data from '@/types/interfaces/Data'
import type Sector from '@/types/Sector'

export default interface PieData extends Data {
    values: Sector[]
    innerRadius: number
    innerTitle: string
    labelPercent: boolean
    enableMerging?: boolean
    startAngle?: number
}