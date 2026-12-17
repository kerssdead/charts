import { Browser, BrowserContext, BrowserType, chromium, firefox, Page, webkit } from 'playwright'
import { createHash } from 'crypto'
import * as fs from 'fs'
import * as path from 'path'
import { performance } from 'perf_hooks'
import { ChartType } from '../src/static/enums/ChartEnums'
import { createGenerator } from './generator'
import { appendFatalRecord, getErrorDetails } from './errorLog'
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
let runningBrowser: Browser | null = null
const MAX_MINIMIZE_ATTEMPTS = 250
const MAX_MINIMIZE_MS = 15000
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

type FuzzStep = {
    action: string
    waitMs?: number
    x?: number
    y?: number
    moveSteps?: number
    deltaY?: number
    toX?: number
    toY?: number
    key?: string
    size?: number[] | { width: number, height: number }
}

type FuzzRepro = { g: any, g2: any, steps: FuzzStep[], initialWait: number, deviceScaleFactor: number }

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

const failureKey = (kind: string, message: string) => {
    const text = message.split('\n')[0].trim()
        .replace(/file:\/\/\S+/g, '<file>')
        .replace(/\d+(\.\d+)?/g, 'N')
        .slice(0, 200)

    return createHash('sha1').update((kind === 'console' ? '' : kind) + '|' + text).digest('hex').slice(0, 12)
}

const isValidRepro = (repro: FuzzRepro) => {
    const validSize = (value: any) => Array.isArray(value) && value.length === 2 && value.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0)
    const validSettings = (value: any) => value && typeof value === 'object' && !Array.isArray(value)
    const validActions = ['move', 'click', 'dblclick', 'rclick', 'wheel', 'drag', 'leave', 'key', 'resize', 'viewportresize', 'legendsweep', 'menu', 'applySettings', 'render+destroy', 'destroy']
    const validKeys = ['Escape', 'Tab', 'Shift+Tab', 'Enter', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Shift+F10', 'ContextMenu']
    const validNumber = (value: number | undefined) => value === undefined || Number.isFinite(value)

    if (!repro || !repro.g || !validSettings(repro.g.settings) || !validSize(repro.g.size) || !Array.isArray(repro.steps))
        return false

    if (repro.g2 && !validSettings(repro.g2.settings))
        return false

    if (!Number.isFinite(repro.initialWait) || repro.initialWait < 0 || ![1, 1.5, 2].includes(repro.deviceScaleFactor))
        return false

    return repro.steps.every(step => {
        if (!step || !validActions.includes(step.action) || (step.waitMs !== undefined && (!Number.isFinite(step.waitMs) || step.waitMs < 0)))
            return false

        if (![step.x, step.y, step.toX, step.toY, step.deltaY].every(validNumber))
            return false

        if (step.moveSteps !== undefined && (!Number.isInteger(step.moveSteps) || step.moveSteps < 1))
            return false

        if (step.action === 'key' && !validKeys.includes(step.key || 'Escape'))
            return false

        if (step.action === 'resize')
            return validSize(step.size)

        if (step.action === 'viewportresize') {
            const size = step.size as { width: number, height: number } | undefined

            return size && Number.isFinite(size.width) && size.width >= 1
                && Number.isFinite(size.height) && size.height >= 1
        }

        return true
    })
}

const shrinkCandidates = function* (value: any, path: (string | number)[] = []): Generator<{ path: (string | number)[], value?: unknown, remove?: boolean, count?: number, arrayRange?: boolean }> {
    if (Array.isArray(value)) {
        for (let size = Math.ceil(value.length / 2); size > 0; size = Math.floor(size / 2))
            for (let start = 0; start + size <= value.length; start++)
                yield { path, value: start, remove: true, count: size, arrayRange: true }

        for (let index = 0; index < value.length; index++)
            yield* shrinkCandidates(value[index], [...path, index])
    } else if (value && typeof value === 'object') {
        for (const key of Object.keys(value))
            if (!['action', 'g', 'steps', 'initialWait', 'deviceScaleFactor'].includes(key))
                yield { path: [...path, key], remove: true }

        for (const key of Object.keys(value))
            yield* shrinkCandidates(value[key], [...path, key])
    } else if (typeof value === 'number') {
        for (const candidate of [0, 1, -1])
            if (candidate !== value)
                yield { path, value: candidate }
    } else if (typeof value === 'string') {
        if (path[path.length - 1] === 'action')
            return

        for (const candidate of ['', 'a', '0'])
            if (candidate !== value)
                yield { path, value: candidate }
    } else if (typeof value === 'boolean' && value) {
        yield { path, value: false }
    }
}

const profileTotals = { frameMs: 0, frameMax: 0, frameCount: 0, textCheckMs: 0, textPairs: 0 }
const profileActions: Record<string, { elapsed: number, count: number }> = {}

async function main() {
    fs.mkdirSync(path.dirname(OUT), { recursive: true })
    fs.writeFileSync(OUT, '')

    const browser = await BROWSERS[BROWSER].launch()
    runningBrowser = browser
    const end = Date.now() + DURATION

    let iter = 0
    let failures = 0
    let page!: Page
    let ctx: BrowserContext | undefined
    let consoleLog: string[] = []
    let currentDeviceScaleFactor = 1

    const newPage = async (requestedDeviceScaleFactor?: number) => {
        if (ctx)
            await ctx.close()

        currentDeviceScaleFactor = requestedDeviceScaleFactor ?? pick([1, 2, 1.5])

        ctx = await browser.newContext({
            viewport: { width: 1600, height: 1100 },
            deviceScaleFactor: currentDeviceScaleFactor
        })

        page = await ctx.newPage()

        consoleLog = []

        page.on('console', message => {
            if (message.type() === 'error' || message.type() === 'warning')
                consoleLog.push(message.type() + ': ' + message.text())
        })

        page.on('pageerror', error => consoleLog.push('pageerror: ' + (error.stack || error.message)))
        page.on('requestfailed', request => consoleLog.push(`requestfailed: ${ request.method() } ${ request.url() } ${ request.failure()?.errorText || '' }`))
        page.on('crash', () => consoleLog.push('page crashed'))

        await page.goto('file://' + path.join(__dirname, 'page.html') + (process.env.PROFILE === '1' ? '?profile' : ''))
    }

    await newPage()

    const replay = async (repro: FuzzRepro) => {
        await newPage(repro.deviceScaleFactor)
        let fatal: string | null = null

        try {
            await page.evaluate(({ settings, size }) => {
                const el = document.getElementById('chart')!

                el.style.width = size[0] + 'px'
                el.style.height = size[1] + 'px'

                const dark = settings.dark

                settings.isDarkThemeFunction = () => dark

                if (settings.contextMenu)
                    settings.contextMenu.forEach((button: any) => button.action = () => {})

                window.__chart = OCharts.chart(el, settings)
            }, repro.g).catch(e => {
                throw new Error('create: ' + e.message)
            })

            await page.waitForTimeout(repro.initialWait)
            await page.evaluate(() => window.__collectTextIssues())

            let box = await page.locator('#chart canvas').first().boundingBox({ timeout: 1000 })

            for (const step of repro.steps) {
                const x = step.x ?? 0
                const y = step.y ?? 0

                switch (step.action) {
                    case 'move':
                        await page.mouse.move(x, y, { steps: step.moveSteps ?? 1 })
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
                        await page.mouse.wheel(0, step.deltaY ?? 0)
                        await page.keyboard.up('Control')
                        break
                    case 'drag':
                        await page.mouse.move(x, y)
                        await page.mouse.down()
                        await page.mouse.move(step.toX ?? x, step.toY ?? y, { steps: 5 })
                        await page.mouse.up()
                        break
                    case 'leave':
                        await page.mouse.move(1590, 1090)
                        break
                    case 'key':
                        await page.keyboard.press(step.key ?? 'Escape')
                        break
                    case 'resize': {
                        const size = step.size as number[]

                        await page.evaluate(size => {
                            const el = document.getElementById('chart')!

                            el.style.width = size[0] + 'px'
                            el.style.height = size[1] + 'px'
                        }, size)
                        break
                    }
                    case 'viewportresize': {
                        const size = step.size as { width: number, height: number }

                        await page.setViewportSize(size)
                        box = await page.locator('#chart canvas').first().boundingBox({ timeout: 1000 })
                        break
                    }
                    case 'legendsweep':
                        if (box) {
                            for (let yy = box.y + box.height - 5; yy > box.y + box.height - 60; yy -= 15)
                                for (let xx = box.x + 5; xx < box.x + box.width; xx += Math.max(40, Math.ceil(box.width / 16)))
                                    await page.mouse.move(xx, yy)

                            await page.mouse.click(box.x + box.width / 2, box.y + box.height - 15)
                        }
                        break
                    case 'menu':
                        if (box) {
                            await page.mouse.click(box.x + box.width - 15, box.y + 15)
                            await page.waitForTimeout(100)
                            await page.mouse.click(box.x + box.width - 40, box.y + 60)
                        }
                        break
                    case 'applySettings':
                        if (repro.g2)
                            await page.evaluate(({ settings }) => {
                                const dark = settings.dark

                                settings.isDarkThemeFunction = () => dark
                                window.__chart.applySettings(settings)
                            }, repro.g2)
                        break
                    case 'render+destroy':
                        await page.evaluate(() => {
                            window.__chart.render()
                            window.__chart.destroy()
                            window.__chart.render()
                            window.__chart.applySettings({})
                        })
                        break
                    case 'destroy':
                        await page.evaluate(() => window.__chart.destroy())
                        break
                }

                await page.waitForTimeout(step.waitMs ?? 0)
            }

            if (!repro.steps.some(step => step.action === 'destroy' || step.action === 'render+destroy'))
                await page.evaluate(() => window.__chart.destroy())

            await page.waitForTimeout(30)

            const leftovers = await page.evaluate(() => document.getElementById('chart')!.children.length)

            if (leftovers)
                await page.evaluate(n => window.__issues.push({ kind: 'leak', msg: `${ n } children left in container after destroy` }), leftovers)
        } catch (e) {
            fatal = getErrorDetails(e)
        }

        let issues: { kind: string, msg: string }[] = []

        try {
            issues = await page.evaluate(() => window.__issues)
        } catch (error) {
            fatal = fatal || `Could not read replay issues: ${ getErrorDetails(error) }`
        }

        const failures = [
            ...(fatal ? [{ kind: 'fatal', msg: fatal }] : []),
            ...issues.filter(issue => isFailure(issue, STRICT)),
            ...consoleLog.filter(message => !isNoiseMessage(message)).map(msg => ({ kind: 'console', msg }))
        ]

        return failures
    }

    const minimize = async (repro: FuzzRepro, target: string, deadline: number) => {
        let current = clone(repro)
        let attempts = 0

        const preservesFailure = async (candidate: FuzzRepro) => {
            if (++attempts > MAX_MINIMIZE_ATTEMPTS || Date.now() >= deadline)
                return false

            if (!isValidRepro(candidate))
                return false

            try {
                return (await replay(candidate)).some(failure => failureKey(failure.kind, failure.msg) === target)
            } catch (error) {
                throw new Error(`Could not replay minimized case: ${ getErrorDetails(error) }`)
            }
        }

        if (!(await preservesFailure(current)))
            return { repro: current, attempts, complete: false }

        let changed = true

        while (changed && attempts < MAX_MINIMIZE_ATTEMPTS && Date.now() < deadline) {
            changed = false

            for (const shrink of shrinkCandidates(current)) {
                const candidate = clone(current)

                if (shrink.arrayRange) {
                    const array = shrink.path.reduce((value: any, key) => value[key], candidate) as unknown[]

                    array.splice(shrink.value as number, shrink.count)
                } else {
                    const parentPath = shrink.path.slice(0, -1)
                    const key = shrink.path[shrink.path.length - 1]
                    const parent = parentPath.reduce((value: any, part) => value[part], candidate) as any

                    if (shrink.remove) {
                        if (Array.isArray(parent))
                            parent.splice(key as number, 1)
                        else
                            delete parent[key as string]
                    } else if (shrink.path.length) {
                        parent[key] = shrink.value
                    }
                }

                if (await preservesFailure(candidate)) {
                    current = candidate
                    changed = true

                    break
                }
            }
        }

        return { repro: current, attempts, complete: !changed && Date.now() < deadline }
    }

    while (Date.now() < end && iter < MAX_ITERATIONS) {
        const totalStarted = performance.now()
        iter++

        const generationStarted = performance.now()
        const caseSeed = G.seed
        const forcedType = COVER_CHART_TYPES ? CHART_TYPES[iter - 1] : undefined
        const g = gen(forcedType)
        const g2 = chance(0.3) ? gen() : null
        const steps: FuzzStep[] = []
        timings['case generation'] += performance.now() - generationStarted
        const t0 = Date.now()
        const caseDeviceScaleFactor = currentDeviceScaleFactor

        let fatal: string | null = null
        let initialWait = 100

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

            initialWait = ri(50, iter % 5 === 0 ? 1200 : 300)

            await measure('timed waits', async () => page.waitForTimeout(initialWait))

            await measure('text checks', async () => {
                await page.evaluate(() => window.__collectTextIssues())
            })

            let box = await measure('page setup', async () => page.locator('#chart canvas')
                                                                  .first()
                                                                  .boundingBox({ timeout: 1000 }))
            const nActions = ri(3, 25)

            for (let k = 0; k < nActions && box; k++) {
                const x = box.x + rnd() * box.width
                const y = box.y + rnd() * box.height
                const a = pick([
                    'move', 'move', 'move', 'click', 'rclick', 'wheel', 'drag', 'dblclick', 'leave', 'resize', 'key',
                    'legendsweep', 'menu', 'viewportresize'
                ])

                const step: FuzzStep = { action: a, x, y }

                steps.push(step)

                const actionStarted = performance.now()
                let actionWait = 0

                switch (a) {
                    case 'move':
                        step.moveSteps = ri(1, 5)
                        await page.mouse.move(x, y, { steps: step.moveSteps })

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
                        step.deltaY = pick([-500, -100, 100, 500])
                        await page.mouse.wheel(0, step.deltaY)
                        await page.keyboard.up('Control')

                        break

                    case 'drag':
                        step.toX = x + ri(-300, 300)
                        step.toY = y + ri(-200, 200)
                        await page.mouse.move(x, y)
                        await page.mouse.down()
                        await page.mouse.move(step.toX, step.toY, { steps: 5 })
                        await page.mouse.up()

                        break

                    case 'leave':
                        await page.mouse.move(1590, 1090)

                        break

                    case 'key':
                        step.key = pick([
                            'Escape', 'Tab', 'Shift+Tab', 'Enter', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp',
                            'ArrowDown', 'Home', 'End', 'Shift+F10', 'ContextMenu'
                        ])
                        await page.keyboard.press(step.key)

                        break

                    case 'resize': {
                        const s = [ri(1, 1500), ri(1, 1000)]

                        step.size = s

                        await page.evaluate(s => {
                            const el = document.getElementById('chart')!

                            el.style.width = s[0] + 'px'
                            el.style.height = s[1] + 'px'
                        }, s)

                        break
                    }

                    case 'viewportresize': {
                        const s = { width: ri(320, 1920), height: ri(240, 1200) }

                        step.size = s

                        await page.setViewportSize(s)

                        box = await page.locator('#chart canvas')
                                         .first()
                                         .boundingBox({ timeout: 1000 })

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

                step.waitMs = ri(0, 50)
                await measure('timed waits', async () => page.waitForTimeout(step.waitMs!))
            }

            if (g2) {
                const applyStep: FuzzStep = { action: 'applySettings', waitMs: ri(50, 600) }

                steps.push(applyStep)

                await measure('settings/lifecycle', async () => {
                    await page.evaluate(({ settings }) => {
                        const dark = settings.dark

                        settings.isDarkThemeFunction = () => dark

                        window.__chart.applySettings(settings)
                    }, g2)
                })

                await measure('timed waits', async () => page.waitForTimeout(applyStep.waitMs!))

                if (box) {
                    steps.push({ action: 'move', x: box.x + box.width / 2, y: box.y + box.height / 2, moveSteps: 4 })
                    await measure('settings/lifecycle', async () => page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 }))
                }
            }

            await measure('settings/lifecycle', async () => {
                if (chance(0.2)) {
                    steps.push({ action: 'render+destroy' })

                    await page.evaluate(() => {
                        window.__chart.render()
                        window.__chart.destroy()
                        window.__chart.render()
                        window.__chart.applySettings({})
                    })
                } else {
                    steps.push({ action: 'destroy' })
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
            fatal = getErrorDetails(e)
        }

        let issues: { kind: string, msg: string }[] = []

        try {
            issues = await page.evaluate(() => window.__issues)
        } catch (error) {
            issues = []
            fatal = fatal || `Could not read case issues: ${ getErrorDetails(error) }`
        }

        const consoleMessages = consoleLog.slice()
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
        } catch (error) {
            fatal = fatal || `Could not read fuzzer profile: ${ getErrorDetails(error) }`
        }

        if (process.env.PROFILE === '1' || fatal || issues.length || consoleMessages.length || dt > 20000) {
            const record: any = {
                iter,
                caseSeed,
                fatal,
                issues,
                console: consoleMessages,
                steps,
                dt,
                g,
                g2,
                deviceScaleFactor: caseDeviceScaleFactor
            }

            const targets = [
                ...(fatal ? [{ kind: 'fatal', msg: fatal }] : []),
                ...issues.filter(issue => isFailure(issue, STRICT)),
                ...consoleMessages.filter(message => !isNoiseMessage(message)).map(msg => ({ kind: 'console', msg }))
            ]

            if (targets.length) {
                record.minimized = {}
                const deadline = Date.now() + MAX_MINIMIZE_MS

                for (const target of new Map(targets.map(issue => [failureKey(issue.kind, issue.msg), issue])).entries()) {
                    if (Date.now() >= deadline)
                        break

                    const [signature] = target

                    try {
                        const result = await minimize({ g, g2, steps, initialWait, deviceScaleFactor: caseDeviceScaleFactor }, signature, deadline)

                        record.minimized[signature] = result.repro
                        console.log(`minimized ${ signature }: ${ result.attempts } replays${ result.complete ? '' : ' (limit reached)' }`)
                    } catch (error) {
                        fatal = fatal || `Could not minimize ${ signature }: ${ getErrorDetails(error) }`
                        record.fatal = fatal
                        console.error(fatal)
                    }
                }

                try {
                    await newPage(caseDeviceScaleFactor)
                } catch (error) {
                    fatal = fatal || `Could not restore browser page: ${ getErrorDetails(error) }`
                    record.fatal = fatal
                    console.error(fatal)
                }
            }

            fs.appendFileSync(OUT, JSON.stringify(record) + '\n')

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
                          .catch(error => {
                              throw new Error(`Could not clean up fuzzer page: ${ getErrorDetails(error) }`)
                          })
        })

        timings.total += performance.now() - totalStarted

        if (process.env.PROFILE === '1')
            console.log(`profile iteration ${ iter } steps: ${ steps.map(step => step.action).join(', ') }`)

        if (iter % 20 === 0)
            console.log(`iter ${ iter } ${ Math.round((end - Date.now()) / 1000) }s left`)
    }

    await browser.close()
    runningBrowser = null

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
    .catch(async e => {
        appendFatalRecord(OUT, seed, e)
        process.exitCode = 1

        if (runningBrowser) {
            try {
                await runningBrowser.close()
                runningBrowser = null
            } catch (closeError) {
                console.error(`Could not close browser after fuzzer error: ${ getErrorDetails(closeError) }`)
            }
        }
    })