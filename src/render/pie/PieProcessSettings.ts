import type ChartSettings from '@/types/ChartSettings'
import type ProcessSettings from '@/types/ProcessSettings'

type PieProcessSettings = ProcessSettings & Pick<ChartSettings, 'enableOther'>

export default PieProcessSettings