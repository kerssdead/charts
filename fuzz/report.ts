import { execFileSync } from 'child_process'
import { createHash } from 'crypto'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import { getErrorDetails } from './errorLog'
import { FuzzIssue, isFailure, isNoiseMessage } from './failures'
import { createIssueArgs, ReportIssue, reportBugs } from './reporting'

type FuzzRecord = {
    iter: number
    caseSeed: number
    fatal: string | null
    issues: FuzzIssue[]
    console: string[]
    steps: FuzzStep[]
    dt: number
    g: unknown
    g2: unknown
    deviceScaleFactor?: number
    minimized?: Record<string, FuzzRepro>
}

type FuzzStep = string | { action: string, waitMs?: number, x?: number, y?: number, toX?: number, toY?: number, key?: string, size?: number[] | { width: number, height: number } }
type FuzzRepro = { g: unknown, g2: unknown, steps: FuzzStep[], initialWait: number, deviceScaleFactor: number }

type Bug = {
    signature: string
    title: string
    message: string
    browsers: Set<string>
    count: number
    sample: FuzzRecord
}

const ROOT = process.argv[2] || path.join(__dirname, 'results')
const STRICT = !!process.env.STRICT
const DRY_RUN = !!process.env.DRY_RUN
const LABEL = 'fuzzer'
const MAX_SETTINGS_LENGTH = 20000

const firstLine = (text: string) => text.split('\n')[0].trim()

const normalize = (text: string) => {
    return firstLine(text)
        .replace(/file:\/\/\S+/g, '<file>')
        .replace(/\d+(\.\d+)?/g, 'N')
        .slice(0, 200)
}

const getTitle = (kind: string, message: string, record: FuzzRecord) => {
    const settings = (record.g as { settings?: { type?: string } } | null)?.settings
    const chart = settings?.type ? `${ settings.type } chart` : 'Chart'
    const overlap = message.match(/^overlap "(.+?)" & "(.+?)"/)
    const outside = message.match(/^text "(.+?)"/)

    if (kind === 'textoverlap')
        return `${ chart } labels overlap${ overlap ? `: ${ overlap[1] } / ${ overlap[2] }` : '' }`.slice(0, 120)

    if (kind === 'textoutside')
        return `${ chart } text overflows${ outside ? `: ${ outside[1] }` : '' }`.slice(0, 120)

    const titles: Record<string, string> = {
        leak: `${ chart } leaves elements after destroy`,
        slow: `${ chart } iteration takes too long`
    }

    return (titles[kind] || `${ chart } error: ${ firstLine(message).replace(/^(?:Error|pageerror):\s*/i, '') }`).slice(0, 120)
}

const getFailures = (record: FuzzRecord, strict: boolean) => {
    const failures: FuzzIssue[] = []

    if (record.fatal)
        failures.push({ kind: 'fatal', msg: record.fatal })

    record.issues
        .filter(issue => isFailure(issue, strict))
        .forEach(issue => failures.push(issue))

    record.console
        .filter(message => !isNoiseMessage(message))
        .forEach(message => failures.push({ kind: 'console', msg: message }))

    if (record.dt > 20000)
        failures.push({ kind: 'slow', msg: 'Iteration took more than 20s' })

    return failures
}

const readRecords = (file: string) => {
    return fs.readFileSync(file, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map(line => JSON.parse(line) as FuzzRecord)
}

const collectBugs = () => {
    const bugs = new Map<string, Bug>()

    if (!fs.existsSync(ROOT))
        return bugs

    for (const dir of fs.readdirSync(ROOT)) {
        const file = path.join(ROOT, dir, 'results.jsonl')

        if (!fs.existsSync(file))
            continue

        const strict = STRICT || dir.startsWith('fuzz-strict-results-')
        const browser = dir.replace(/^fuzz-(?:strict-)?results-/, '')

        for (const record of readRecords(file))
            for (const failure of getFailures(record, strict)) {
                const kind = failure.kind === 'console' ? '' : failure.kind
                const text = normalize(failure.msg)
                const signature = createHash('sha1')
                    .update(kind + '|' + text)
                    .digest('hex')
                    .slice(0, 12)
                const bug = bugs.get(signature)

                if (bug) {
                    bug.browsers.add(browser)
                    bug.count++

                    continue
                }

                bugs.set(signature, {
                    signature,
                    title: getTitle(kind, failure.msg, record),
                    message: failure.msg,
                    browsers: new Set([browser]),
                    count: 1,
                    sample: record
                })
            }
    }

    return bugs
}

const gh = (args: string[]) => {
    try {
        return execFileSync('gh', args, { encoding: 'utf8' })
    } catch (error) {
        const failure = error as Error & { stderr?: Buffer | string, stdout?: Buffer | string }
        const details = [failure.stderr, failure.stdout, failure.message]
            .filter(Boolean)
            .map(String)
            .join('\n')

        throw new Error(`gh ${ args[0] } failed: ${ details }`)
    }
}

const getKnownIssues = () => {
    const issues = JSON.parse(gh([
        'issue', 'list',
        '--label', LABEL,
        '--state', 'all',
        '--limit', '1000',
        '--json', 'body,number,state'
    ])) as ReportIssue[]

    return issues
}

const buildBody = (bug: Bug) => {
    const sample = bug.sample.minimized?.[bug.signature] || bug.sample
    const initial = sample.g as { settings?: unknown, size?: unknown } | null
    const applied = sample.g2 as { settings?: unknown } | null
    const settings = JSON.stringify({
        settings: initial?.settings ?? sample.g,
        size: initial?.size,
        appliedSettings: applied?.settings,
        deviceScaleFactor: 'deviceScaleFactor' in sample ? sample.deviceScaleFactor : undefined
    })
    const steps = [
        ...('initialWait' in sample && sample.initialWait ? [`wait ${ sample.initialWait } ms`] : []),
        ...sample.steps.map(step => {
            if (typeof step === 'string')
                return step

            let description: string

            switch (step.action) {
                case 'resize':
                    description = `resize chart to ${(step.size as number[]).join('x')}`
                    break
                case 'viewportresize': {
                    const size = step.size as { width: number, height: number }

                    description = `resize browser to ${ size.width }x${ size.height }`
                    break
                }
                case 'click':
                case 'dblclick':
                case 'rclick':
                    description = `${ step.action } at (${ Math.round(step.x || 0) }, ${ Math.round(step.y || 0) })`
                    break
                case 'move':
                    description = `move pointer to (${ Math.round(step.x || 0) }, ${ Math.round(step.y || 0) })`
                    break
                case 'drag':
                    description = `drag from (${ Math.round(step.x || 0) }, ${ Math.round(step.y || 0) }) to (${ Math.round(step.toX || 0) }, ${ Math.round(step.toY || 0) })`
                    break
                case 'key':
                    description = `press ${ step.key }`
                    break
                default:
                    description = step.action
            }

            return step.waitMs ? `${ description }, wait ${ step.waitMs } ms` : description
        })
    ]

    return [
        '<!-- fuzz-signature: ' + bug.signature + ' -->',
        '',
        `Browser: ${ [...bug.browsers].join(', ') }`,
        '',
        'Steps to reproduce:',
        steps.length ? steps.map((step, index) => `${ index + 1 }. ${ step }`).join('\n') : '1. Render the chart.',
        '',
        'Chart settings:',
        '```json',
        settings.length > MAX_SETTINGS_LENGTH ? settings.slice(0, MAX_SETTINGS_LENGTH) + '... truncated' : settings,
        '```'
    ].join('\n')
}

const createIssue = (bug: Bug) => {
    const file = path.join(os.tmpdir(), `fuzz-issue-${ bug.signature }.md`)

    fs.writeFileSync(file, buildBody(bug))

    return gh(createIssueArgs(bug.title, file, LABEL)).trim()
}

const main = () => {
    const bugs = collectBugs()

    console.log(`${ bugs.size } distinct bugs`)

    if (!bugs.size)
        return

    if (!DRY_RUN)
        gh(['label', 'create', LABEL, '--force', '--description', 'Found by the fuzzer'])

    const issues = DRY_RUN ? [] : getKnownIssues()
    const failures = reportBugs(bugs.values(), issues, {
        reopen: number => gh(['issue', 'reopen', String(number)]),
        create: bug => DRY_RUN ? `would create ${ bug.signature }: ${ bug.title }` : `created ${ createIssue(bug) }`,
        log: message => console.log(message),
        logError: message => console.error(message)
    })

    if (failures) {
        console.error(`${ failures } issue reports could not be completed`)
        process.exitCode = 1
    }
}

try {
    main()
} catch (error) {
    console.error(`Fuzz report failed: ${ getErrorDetails(error) }`)
    process.exitCode = 1
}
