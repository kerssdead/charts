import type TableHeaderValue from '@/types/TableHeaderValue'
import type TableValue from '@/types/TableValue'

export default interface TableData {
    headers: TableHeaderValue[]
    values: TableValue[]
}