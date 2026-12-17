import Export from '@/export/Export'
import { ChartType } from '@/static/Enums'
import type ChartItem from '@/types/ChartItem'
import type PlotData from '@/types/data/PlotData'
import PlotSeries from '@/types/PlotSeries'

const getCsv = async (charts: ChartItem[]) => {
    const saveAs = jest.spyOn(Export, 'saveAs').mockResolvedValue()

    Export.asCsv(charts, 'Table')

    const blob = saveAs.mock.calls[0][1]

    saveAs.mockRestore()

    return (await blob.text()).replace('﻿', '')
}

describe('Saving charts as CSV', () => {
    it('Should leave cells of missing values empty', async () => {
        const data = {
            values: [
                new PlotSeries({ label: 'A', values: [{ x: 1, y: 1 }, { x: 2, y: 2 }] }),
                new PlotSeries({ label: 'B', values: [{ x: 1, y: null }] }),
            ],
        } as PlotData

        expect(await getCsv([{ type: ChartType.Plot, data }]))
            .toBe('"","1","2"\n"A","1","2"\n"B","",""\n"","1","2"')
    })

    it('Should escape csv formulas in series labels', async () => {
        const data = {
            values: [new PlotSeries({ label: '=SUM(A1)', values: [{ x: 1, y: 1 }] })],
        } as PlotData

        expect(await getCsv([{ type: ChartType.Plot, data }]))
            .toContain("'=SUM(A1)")
    })

    it('Should double quotes in series labels', async () => {
        const data = {
            values: [new PlotSeries({ label: 'He"ader', values: [{ x: 1, y: 1 }] })],
        } as PlotData

        expect(await getCsv([{ type: ChartType.Plot, data }]))
            .toContain('"He""ader"')
    })

    it('Should use the default file name without a title', () => {
        const saveAs = jest.spyOn(Export, 'saveAs').mockResolvedValue()

        Export.asCsv([], '')

        expect(saveAs.mock.calls[0][0])
            .toMatch(/.+\.csv$/)
        saveAs.mockRestore()
    })
})