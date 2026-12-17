import path from 'node:path'
import { pathToFileURL } from 'node:url'

import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

import noop from '@/helpers/Noop'

import type { FuzzCase } from '../fuzz/generator'
import { createGenerator } from '../fuzz/generator'

type Step =
    | { action: 'drag'; x: number; y: number; toX: number; toY: number; waitMs: number }
    | { action: 'click'; x: number; y: number; waitMs: number }
    | { action: 'leave'; waitMs: number }
    | { action: 'legendsweep'; waitMs: number }
    | { action: 'wheel'; x: number; y: number; deltaY: number; waitMs: number }
    | { action: 'viewportresize'; size: { width: number; height: number }; waitMs: number }
    | { action: 'applySettings'; waitMs: number }

interface BoundingBox {
    x: number
    y: number
    width: number
    height: number
}

async function getCanvasBox(page: Page): Promise<BoundingBox> {
    const box = await page.locator('#chart canvas').first().boundingBox()

    if (!box) {
        throw new Error('Expected the chart canvas')
    }

    return box
}

async function runStep(page: Page, step: Step, box: BoundingBox, settings: FuzzCase['settings']): Promise<BoundingBox> {
    switch (step.action) {
        case 'drag':
            await page.mouse.move(step.x, step.y)
            await page.mouse.down()
            await page.mouse.move(step.toX, step.toY, { steps: 5 })
            await page.mouse.up()
            break
        case 'click':
            await page.mouse.click(step.x, step.y)
            break
        case 'leave':
            await page.mouse.move(1590, 1090)
            break
        case 'legendsweep':
            for (let y = box.y + box.height - 5; y > box.y + box.height - 60; y -= 15) {
                for (let x = box.x + 5; x < box.x + box.width; x += Math.max(40, Math.ceil(box.width / 16))) {
                    await page.mouse.move(x, y)
                }
            }

            await page.mouse.click(box.x + box.width / 2, box.y + box.height - 15)
            break
        case 'wheel':
            await page.mouse.move(step.x, step.y)
            await page.keyboard.down('Control')
            await page.mouse.wheel(0, step.deltaY)
            await page.keyboard.up('Control')
            break
        case 'viewportresize':
            await page.setViewportSize(step.size)

            return getCanvasBox(page)
        case 'applySettings':
            await page.evaluate(settings => {
                const dark = settings.dark

                settings.isDarkThemeFunction = () => dark
                ;(window as any).__chart.applySettings(settings)
            }, settings)
            break
    }

    return box
}

async function getTextOverflows(page: Page): Promise<string[]> {
    return page.evaluate<string[]>(() => {
        const frame = (window as any).__frame

        return (window as any).__text
            .filter((text: { frame: number; y: number; ch: number; alpha: number }) => {
                return text.frame === frame && text.alpha >= 0.05 && (text.y < 0 || text.y > text.ch)
            })
            .map((text: { s: string; y: number; ch: number }) => {
                return `${ text.s }: ${ String(text.y) } > ${ String(text.ch) }`
            })
    })
}

test('Issue #553 should keep tree bar text inside the canvas after resize and settings update', async ({ browser }) => {
    const generator = createGenerator(1443996008)
    const initial = generator.gen()
    const updated = generator.chance(0.3) ? generator.gen() : null
    const initialWait = generator.ri(50, 1200)
    const steps: Step[] = [
        { action: 'drag', x: 506.79559241980314, y: 292.43968648370355, toX: 478.79559241980314, toY: 418.43968648370355, waitMs: 18 },
        { action: 'click', x: 45.578258857131004, y: 192.3517652321607, waitMs: 6 },
        { action: 'leave', waitMs: 39 },
        { action: 'legendsweep', waitMs: 12 },
        { action: 'wheel', x: 375.3014536574483, y: 467.66222291626036, deltaY: -500, waitMs: 7 },
        { action: 'viewportresize', size: { width: 1328, height: 359 }, waitMs: 13 },
        { action: 'click', x: 524.6860576793551, y: 171.20792786590755, waitMs: 38 },
        { action: 'wheel', x: 753.4265927970409, y: 342.50497119501233, deltaY: -500, waitMs: 45 },
        { action: 'applySettings', waitMs: 261 },
    ]
    const settings = updated?.settings
    const context = await browser.newContext({
        viewport: { width: 1600, height: 1100 },
        deviceScaleFactor: 2,
    })
    const page = await context.newPage()
    const overflows: string[] = []

    try {
        expect(initial.settings.type)
            .toBe('tree-bar')
        expect(initial.size)
            .toEqual([800, 500])
        expect(initial.settings.data.values)
            .toHaveLength(30)
        if (!settings) {
            throw new Error('Expected the generated updated settings')
        }

        expect(settings.type)
            .toBe('tree-bar')
        expect(JSON.stringify(initial.settings.data.values))
            .toContain('Supercalifragilisticexpialidocious11')
        expect(initialWait)
            .toBe(785)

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
        let box = await getCanvasBox(page)

        for (const step of steps) {
            box = await runStep(page, step, box, settings)
            await page.waitForTimeout(step.waitMs)
            overflows.push(...await getTextOverflows(page))
        }

        const canvasHeight = await page.locator('#chart canvas').first().evaluate((canvas: HTMLCanvasElement) => canvas.height)

        expect(canvasHeight)
            .toBe(1000)
        expect(overflows)
            .toEqual([])

        await page.evaluate(() => (window as any).__chart.destroy())
    } finally {
        await context.close()
    }
})