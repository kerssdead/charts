import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect, test } from '@playwright/test'

import noop from '@/helpers/Noop'

import { createGenerator } from '../fuzz/generator'

test('Issue #552 should keep labels in a multi-chart dashboard from overlapping', async ({ browser }) => {
    const generator = createGenerator(411600519)
    const initial = generator.gen()
    const updated = generator.chance(0.3) ? generator.gen() : null
    const initialWait = generator.ri(50, 300)
    const context = await browser.newContext({
        viewport: { width: 1600, height: 1100 },
        deviceScaleFactor: 2,
    })
    const page = await context.newPage()

    try {
        expect(initial.settings.type)
            .toBe('gauge')
        expect(initial.settings.charts)
            .toHaveLength(4)
        expect(initial.settings.charts[3].type)
            .toBe('tree-bar')
        expect(updated)
            .toBeNull()

        await page.goto(pathToFileURL(path.resolve('fuzz/page.html')).href)
        await page.evaluate(({ settings, size }) => {
            const element = document.getElementById('chart')

            if (!element) {
                throw new Error('Expected the chart element')
            }

            element.style.width = `${ String(size[0]) }px`
            element.style.height = `${ String(size[1]) }px`

            const dark = settings.dark
            const options = { ...settings, isDarkThemeFunction: () => dark }

            if (options.contextMenu) {
                options.contextMenu = options.contextMenu.map(button => ({ ...button, action: () => {
                    noop()
                } }))

            }(window as any).__chart = (window as any).OCharts.chart(element, options)
        }, initial)

        await page.waitForTimeout(initialWait)
        await page.evaluate(() => (window as any).__collectTextIssues())
        const overlaps = await page.evaluate(() => {
            return (window as any).__issues
                .filter((issue: { kind: string, msg: string }) => issue.kind === 'textoverlap')
                .map((issue: { msg: string }) => issue.msg)
        })

        expect(overlaps.some(overlap => overlap.includes('"0" & "Same"')))
            .toBe(false)

        await page.evaluate(() => (window as any).__chart.destroy())
    } finally {
        await context.close()
    }
})