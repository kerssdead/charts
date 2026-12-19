import { getTableRows, summarizeTable } from '@/charts/ChartDefinitions'
import { caption, div } from '@/export/TableElements'
import { toTabSeparatedText } from '@/export/TableText'
import TableToolbar from '@/export/TableToolbar'
import TableView from '@/export/TableView'
import { TableClasses } from '@/static/Enums'
import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'
import type ChartItem from '@/types/ChartItem'
import type { IsDisabled } from '@/types/ChartViewState'

const FILTER_MIN_ROWS = 10

interface DecompositionOptions {
    decimals?: number
    texts?: Texts
    locale?: string
}

const Decomposition = {
    fromCharts(
        charts: ChartItem[],
        isDisabled: IsDisabled,
        onSave: () => void,
        { decimals, texts = TextResources, locale }: DecompositionOptions = {},
    ): HTMLDivElement {
        const tables = charts.map(chart => summarizeTable(
            chart,
            getTableRows(chart, isDisabled, texts, locale),
            texts,
        ))
        const views = tables.map(table => new TableView(table, decimals, texts, locale))

        const list = div(TableClasses.List, views.map((view, index) => {
            const chartTitle = charts[index].title

            return charts.length > 1 && chartTitle
                ? div(TableClasses.Group, [caption(chartTitle), view.element])
                : view.element
        }))

        const toolbar = TableToolbar.create({
            canFilter: tables.some(table => table.values.length > FILTER_MIN_ROWS),
            onFilter: query => {
                for (const view of views) {
                    view.filter(query)
                }
            },
            getText: () => tables.map(table => toTabSeparatedText(table, texts)).join('\n\n'),
            onSave,
            texts,
        })

        return div(TableClasses.Tables, [toolbar, list])
    },
}

export default Decomposition