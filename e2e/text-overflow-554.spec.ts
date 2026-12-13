import { expect, test } from '@playwright/test'
import { createGenerator } from '../fuzz/generator'
import { pathToFileURL } from 'url'
import path from 'path'

type Step = {
    action: string
    waitMs?: number
    x?: number
    y?: number
    moveSteps?: number
    toX?: number
    toY?: number
    key?: string
    size?: number[]
}

test('Issue #554 should keep text inside the canvas after resizing and applying settings', async ({ browser }) => {
    const generator = createGenerator(-433096980)
    const initial = generator.gen()
    const updated = generator.chance(0.3) ? generator.gen() : null
    const initialWait = generator.ri(50, 1200)
    const steps: Step[] = [
        { action: 'resize', size: [373, 220], waitMs: 50 },
        { action: 'move', x: 195.6762591842562, y: 10.091481171548367, moveSteps: 3, waitMs: 3 },
        { action: 'leave', waitMs: 35 },
        { action: 'key', key: 'Shift+F10', waitMs: 12 },
        { action: 'click', x: 91.56185411848128, y: 92.23086764104664, waitMs: 3 },
        { action: 'click', x: 143.8638348132372, y: 278.58366295695305, waitMs: 16 },
        { action: 'click', x: 66.6845943313092, y: 49.38204581849277, waitMs: 3 },
        { action: 'dblclick', x: 112.13927646167576, y: 577.33263974078, waitMs: 48 },
        { action: 'drag', x: 123.7053956836462, y: 407.80330379493535, toX: 303.7053956836462, toY: 418.80330379493535, waitMs: 31 },
        { action: 'move', x: 85.1909575983882, y: 205.35328150726855, moveSteps: 2, waitMs: 45 },
        { action: 'leave', waitMs: 6 },
        { action: 'leave', waitMs: 28 },
        { action: 'leave', waitMs: 35 },
        { action: 'legendsweep', waitMs: 25 },
        { action: 'applySettings', waitMs: 339 },
        { action: 'move', x: 100, y: 300, moveSteps: 4 }
    ]
    const context = await browser.newContext({
        viewport: { width: 1600, height: 1200 },
        deviceScaleFactor: 2
    })
    const page = await context.newPage()
    const overflows: string[] = []

    try {
        expect(initial.settings.type)
            .toBe('tree-bar')
        expect(updated?.settings.type)
            .toBe('pie')

        await page.goto(pathToFileURL(path.resolve('fuzz/page.html')).href)
        await page.evaluate(({ settings, size }) => {
            const element = document.getElementById('chart')!

            element.style.width = `${ size[0] }px`
            element.style.height = `${ size[1] }px`

            const dark = settings.dark
            const options = { ...settings, isDarkThemeFunction: () => dark }

            if (options.contextMenu)
                options.contextMenu = options.contextMenu.map(button => ({ ...button, action: () => {} }))

            ;(window as any).__chart = (window as any).OCharts.chart(element, options)
        }, initial)

        await page.waitForTimeout(initialWait)
        const box = await page.locator('#chart canvas').first().boundingBox()

        if (!box || !updated)
            throw new Error('Expected the generated chart and settings')

        for (const step of steps) {
            switch (step.action) {
                case 'resize':
                    await page.evaluate(size => {
                        const element = document.getElementById('chart')!

                        element.style.width = `${ size[0] }px`
                        element.style.height = `${ size[1] }px`
                    }, step.size!)
                    break
                case 'move':
                    await page.mouse.move(step.x!, step.y!, { steps: step.moveSteps ?? 1 })
                    break
                case 'click':
                    await page.mouse.click(step.x!, step.y!)
                    break
                case 'dblclick':
                    await page.mouse.dblclick(step.x!, step.y!)
                    break
                case 'drag':
                    await page.mouse.move(step.x!, step.y!)
                    await page.mouse.down()
                    await page.mouse.move(step.toX!, step.toY!, { steps: 5 })
                    await page.mouse.up()
                    break
                case 'leave':
                    await page.mouse.move(1590, 1090)
                    break
                case 'key':
                    await page.keyboard.press(step.key!)
                    break
                case 'legendsweep':
                    for (let y = box.y + box.height - 5; y > box.y + box.height - 60; y -= 15)
                        for (let x = box.x + 5; x < box.x + box.width; x += Math.max(40, Math.ceil(box.width / 16)))
                            await page.mouse.move(x, y)

                    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 15)
                    break
                case 'applySettings':
                    await page.evaluate(settings => {
                        const dark = settings.dark

                        settings.isDarkThemeFunction = () => dark
                        ;(window as any).__chart.applySettings(settings)
                    }, updated.settings)
                    break
            }

            await page.waitForTimeout(step.waitMs ?? 0)
            await page.evaluate(() => (window as any).__collectTextIssues())

            const frameOverflows = await page.evaluate(() => {
                const frame = (window as any).__frame

                return (window as any).__text
                    .filter((text: { frame: number, y: number, ch: number, alpha: number }) => {
                        return text.frame === frame && text.alpha >= 0.05 && (text.y < 0 || text.y > text.ch)
                    })
                    .map((text: { s: string, y: number, ch: number }) => `${ text.s }: ${ text.y } > ${ text.ch }`)
            })

            overflows.push(...frameOverflows)
        }

        const canvasHeight = await page.locator('#chart canvas').first().evaluate((canvas: HTMLCanvasElement) => canvas.height)

        expect(canvasHeight)
            .toBe(1200)
        expect(overflows)
            .toEqual([])

        await page.evaluate(() => (window as any).__chart.destroy())
    } finally {
        await context.close()
    }
})
