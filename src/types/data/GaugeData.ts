import type Data from '@/types/interfaces/Data'
import type Sector from '@/types/Sector'

export default interface GaugeData extends Data {
    values: Sector[]
    max: number
    min: number
    innerRadius: number
    enableTrack: boolean
    disableStepLabels: boolean
    enableMerging?: boolean
}