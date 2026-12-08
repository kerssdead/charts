import { BrowserContext, BrowserType, chromium, firefox, Page, webkit } from 'playwright'
import * as fs from 'fs'
import * as path from 'path'
import { performance } from 'perf_hooks'
import { ChartType } from '../src/static/Enums'
import { createGenerator } from './generator'
import { isFailure, isNoiseMessage } from './failures'

declare global {
    interface Window {
        __issues: { kind: string, msg: string }[]

        __text: unknown[]

        __chart: any

        __fuzzProfile: { frameMs: number, frameMax: number, frameCount: number, textCheckMs: number, textPairs: number } | null

        __collectTextIssues: () => void
    }
}

declare const OCharts: any

const DURATION = +(process.env.DURATION || 600) * 1000
const OUT = process.env.OUT || path.join(__dirname, 'results.jsonl')
const STRICT = !!process.env.STRICT
const COVER_CHART_TYPES = process.env.COVER_CHART_TYPES === 'true'
const MAX_ITERATIONS = +(process.env.MAX_ITERATIONS || Infinity)
const BROWSERS: Record<string, BrowserType> = { chromium, firefox, webkit }
const BROWSER = process.env.BROWSER || 'chromium'
const CHART_TYPES = [
    ChartType.Plot,
    ChartType.Pie,
    ChartType.Gauge,
    ChartType.TreeMap,
    ChartType.SegmentedBar,
    ChartType.TreeBar
]

const seed = +(process.env.SEED || Date.now() % 1e9)
const G = createGenerator(seed)
const { gen, rnd, ri, pick, chance } = G
const timings = {
    'case generation': 0,
    'page setup': 0,
    'timed waits': 0,
    'text checks': 0,
    'UI actions': 0,
    'settings/lifecycle': 0,
    'cleanup/context refresh': 0,
    total: 0
}

const measure = async <T>(name: keyof typeof timings, action: () => Promise<T>): Promise<T> => {
    const started = performance.now()

    try {
        return await action()
    } finally {
        timings[name] += performance.now() - started
    }
}

const profileTotals = { frameMs: 0, frameMax: 0, frameCount: 0, textCheckMs: 0, textPairs: 0 }
const profileActions: Record<string, { elapsed: number, count: number }> = {}

async function main() {
    const browser = await BROWSERS[BROWSER].launch()
    const end = Date.now() + DURATION

    let iter = 0
    let failures = 0
    let page!: Page
    let ctx: BrowserContext | undefined
    let consoleLog: string[] = []

    fs.writeFileSync(OUT, '')

    const newPage = async () => {
        if (ctx)
            await ctx.close().catch(() => {})

        ctx = await browser.newContext({
            viewport: { width: 1600, height: 1100 },
            deviceScaleFactor: pick([1, 2, 1.5])
        })

        page = await ctx.newPage()

        consoleLog = []

        page.on('console', message => {
            if (message.type() === 'error' || message.type() === 'warning')
                consoleLog.push(message.type() + ': ' + message.text())
        })

        page.on('pageerror', error => consoleLog.push('pageerror: ' + (error.stack || error.message)))

        await page.goto('file://' + path.join(__dirname, 'page.html') + (process.env.PROFILE === '1' ? '?profile' : ''))
    }

    await newPage()

    while (Date.now() < end && iter < MAX_ITERATIONS) {
        const totalStarted = performance.now()
        iter++

        const generationStarted = performance.now()
        const caseSeed = G.seed
        const forcedType = COVER_CHART_TYPES ? CHART_TYPES[iter - 1] : undefined
        const g = gen(forcedType)
        const g2 = chance(0.3) ? gen() : null
        const steps: string[] = []
        timings['case generation'] += performance.now() - generationStarted
        const t0 = Date.now()

        let fatal: string | null = null

        try {
            consoleLog = []

            await measure('page setup', async () => {
                await page.evaluate(() => {
                    window.__issues = []
                    window.__text = []

                    if (window.__fuzzProfile)
                        Object.assign(window.__fuzzProfile, { frameMs: 0, frameMax: 0, frameCount: 0, textCheckMs: 0, textPairs: 0 })
                })

                await page.evaluate(({ settings, size }) => {
                    const el = document.getElementById('chart')!

                    el.style.width = size[0] + 'px'
                    el.style.height = size[1] + 'px'

                    const dark = settings.dark

                    settings.isDarkThemeFunction = () => dark

                    if (settings.contextMenu)
                        settings.contextMenu.forEach((button: any) => button.action = () => {})

                    window.__chart = OCharts.chart(el, settings)
                }, g)
                          .catch(e => {
                              throw new Error('create: ' + e.message)
                          })
            })

            await measure('timed waits', async () => page.waitForTimeout(ri(50, iter % 5 === 0 ? 1200 : 300)))

            await measure('text checks', async () => {
                await page.evaluate(() => window.__collectTextIssues())
            })

            let box = await measure('page setup', async () => page.locator('#chart canvas')
                                                                  .first()
                                                                  .boundingBox({ timeout: 1000 })
                                                                  .catch(() => null))
            const nActions = ri(3, 25)

            for (let k = 0; k < nActions && box; k++) {
                const x = box.x + rnd() * box.width
                const y = box.y + rnd() * box.height
                const a = pick([
                    'move', 'move', 'move', 'click', 'rclick', 'wheel', 'drag', 'dblclick', 'leave', 'resize', 'key',
                    'legendsweep', 'menu', 'viewportresize'
                ])

                steps.push(a)

                const actionStarted = performance.now()
                let actionWait = 0

                switch (a) {
                    case 'move':
                        await page.mouse.move(x, y, { steps: ri(1, 5) })

                        break

                    case 'click':
                        await page.mouse.click(x, y)

                        break

                    case 'dblclick':
                        await page.mouse.dblclick(x, y)

                        break

                    case 'rclick':
                        await page.mouse.click(x, y, { button: 'right' })

                        break

                    case 'wheel':
                        await page.mouse.move(x, y)
                        await page.keyboard.down('Control')
                        await page.mouse.wheel(0, pick([-500, -100, 100, 500]))
                        await page.keyboard.up('Control')

                        break

                    case 'drag':
                        await page.mouse.move(x, y)
                        await page.mouse.down()
                        await page.mouse.move(x + ri(-300, 300), y + ri(-200, 200), { steps: 5 })
                        await page.mouse.up()

                        break

                    case 'leave':
                        await page.mouse.move(1590, 1090)

                        break

                    case 'key':
                        await page.keyboard.press(pick([
                            'Escape', 'Tab', 'Shift+Tab', 'Enter', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp',
                            'ArrowDown', 'Home', 'End', 'Shift+F10', 'ContextMenu'
                        ]))

                        break

                    case 'resize': {
                        const s = [ri(1, 1500), ri(1, 1000)]

                        steps.push('resize' + s)

                        await page.evaluate(s => {
                            const el = document.getElementById('chart')!

                            el.style.width = s[0] + 'px'
                            el.style.height = s[1] + 'px'
                        }, s)

                        break
                    }

                    case 'viewportresize': {
                        const s = { width: ri(320, 1920), height: ri(240, 1200) }

                        steps.push(`${ s.width }x${ s.height }`)

                        await page.setViewportSize(s)

                        box = await page.locator('#chart canvas')
                                         .first()
                                         .boundingBox({ timeout: 1000 })
                                         .catch(() => null)

                        break
                    }

                    case 'legendsweep':
                        for (let yy = box.y + box.height - 5; yy > box.y + box.height - 60; yy -= 15)
                            for (let xx = box.x + 5; xx < box.x + box.width; xx += Math.max(40, Math.ceil(box.width / 16)))
                                await page.mouse.move(xx, yy)

                        await page.mouse.click(box.x + box.width / 2, box.y + box.height - 15)

                        break

                    case 'menu': {
                        await page.mouse.click(box.x + box.width - 15, box.y + 15)
                        const menuWaitStarted = performance.now()
                        await page.waitForTimeout(100)
                        actionWait = performance.now() - menuWaitStarted
                        await page.mouse.click(box.x + box.width - 40, box.y + 60)

                        break
                    }
                }

                const actionElapsed = performance.now() - actionStarted - actionWait

                timings['UI actions'] += actionElapsed
                timings['timed waits'] += actionWait

                if (process.env.PROFILE === '1') {
                    const actionProfile = profileActions[a] ??= { elapsed: 0, count: 0 }

                    actionProfile.elapsed += actionElapsed
                    actionProfile.count++
                }

                await measure('timed waits', async () => page.waitForTimeout(ri(0, 50)))
            }

            if (g2) {
                steps.push('applySettings')

                await measure('settings/lifecycle', async () => {
                    await page.evaluate(({ settings }) => {
                        const dark = settings.dark

                        settings.isDarkThemeFunction = () => dark

                        window.__chart.applySettings(settings)
                    }, g2)
                })

                await measure('timed waits', async () => page.waitForTimeout(ri(50, 600)))

                if (box)
                    await measure('settings/lifecycle', async () => page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 }))
            }

            await measure('settings/lifecycle', async () => {
                if (chance(0.2)) {
                    steps.push('render+destroy')

                    await page.evaluate(() => {
                        window.__chart.render()
                        window.__chart.destroy()
                        window.__chart.render()
                        window.__chart.applySettings({})
                    })
                } else {
                    await page.evaluate(() => window.__chart.destroy())
                }
            })

            await measure('cleanup/context refresh', async () => {
                await page.evaluate(() => {
                    document.querySelectorAll('dialog, body > div:not(#chart)')
                            .forEach(e => e.remove())
                })

                await page.waitForTimeout(30)

                const leftovers = await page.evaluate(() => document.getElementById('chart')!.children.length)

                if (leftovers)
                    await page.evaluate(n => {
                        window.__issues.push({ kind: 'leak', msg: `${ n } children left in container after destroy` })
                    }, leftovers)
            })
        } catch (e) {
            fatal = String((e as Error).message || e)
                .split('\n')
                .slice(0, 6)
                .join('\n')
        }

        let issues: { kind: string, msg: string }[] = []

        try {
            issues = await page.evaluate(() => window.__issues)
        } catch {
            issues = []
        }

        const consoleMessages = consoleLog.slice(0, 10)
        const dt = Date.now() - t0

        try {
            const profile = await page.evaluate(() => window.__fuzzProfile)

            if (profile) {
                profileTotals.frameMs += profile.frameMs
                profileTotals.frameMax = Math.max(profileTotals.frameMax, profile.frameMax)
                profileTotals.frameCount += profile.frameCount
                profileTotals.textCheckMs += profile.textCheckMs
                profileTotals.textPairs += profile.textPairs
            }
        } catch {
            // The page may have closed after a fatal browser error.
        }

        if (process.env.PROFILE === '1' || fatal || issues.length || consoleMessages.length || dt > 20000) {
            fs.appendFileSync(OUT, JSON.stringify({
                iter,
                caseSeed,
                fatal,
                issues: issues.slice(0, 30),
                console: consoleMessages,
                steps,
                dt,
                g,
                g2
            }) + '\n')

            if (fatal || dt > 20000 || issues.some(issue => isFailure(issue, STRICT)) || consoleMessages.some(message => !isNoiseMessage(message)))
                failures++
        }

        await measure('cleanup/context refresh', async () => {
            if (fatal || iter % 40 === 0)
                await newPage()
            else
                await page.evaluate(() => {
                    document.getElementById('chart')!.innerHTML = ''
                })
                          .catch(async () => await newPage())
        })

        timings.total += performance.now() - totalStarted

        if (process.env.PROFILE === '1')
            console.log(`profile iteration ${ iter } steps: ${ steps.join(', ') }`)

        if (iter % 20 === 0)
            console.log(`iter ${ iter } ${ Math.round((end - Date.now()) / 1000) }s left`)
    }

    await browser.close()

    for (const [name, elapsed] of Object.entries(timings))
        console.log(`${ name }:\t\t${ elapsed.toFixed(2) } ms elapsed\n`)

    if (process.env.PROFILE === '1') {
        console.log(`frame callbacks (${ profileTotals.frameCount }):\t\t${ profileTotals.frameMs.toFixed(2) } ms elapsed\n`)
        console.log(`slowest frame callback:\t\t${ profileTotals.frameMax.toFixed(2) } ms elapsed\n`)
        console.log(`text checks (${ profileTotals.textPairs } pairs):\t\t${ profileTotals.textCheckMs.toFixed(2) } ms elapsed\n`)

        for (const [action, profile] of Object.entries(profileActions))
            console.log(`${ action } actions (${ profile.count }):\t\t${ profile.elapsed.toFixed(2) } ms elapsed\n`)
    }

    console.log(`done: ${ iter } iterations, ${ failures } failing, startSeed ${ seed }, browser ${ BROWSER }, log ${ OUT }`)

    if (failures)
        process.exitCode = 1
}

main()
    .catch(e => {
        console.error(e)

        process.exitCode = 1
    })