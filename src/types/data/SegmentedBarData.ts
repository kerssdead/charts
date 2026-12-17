import type Data from '@/types/interfaces/Data'
import type Sector from '@/types/Sector'
import type SegmentedBarStop from '@/types/SegmentedBarStop'

export default interface SegmentedBarData extends Data {
    values: Sector[]
    stops: SegmentedBarStop[]
    leftLabel?: string
    rightLabel?: string
    percentageMode?: boolean
}