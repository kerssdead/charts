import * as fs from 'fs'
import * as path from 'path'

export const getErrorDetails = (error: unknown) => error instanceof Error ? error.stack || error.message : String(error)

export const appendFatalRecord = (file: string, seed: number, error: unknown) => {
    const details = getErrorDetails(error)
    const record = {
        iter: 0,
        caseSeed: seed,
        fatal: details,
        issues: [],
        console: [],
        steps: [],
        dt: 0,
        g: null,
        g2: null
    }

    console.error(`Unexpected fuzzer termination:\n${ details }`)

    try {
        fs.mkdirSync(path.dirname(file), { recursive: true })
        fs.appendFileSync(file, JSON.stringify(record) + '\n')
    } catch (writeError) {
        console.error(`Could not write fuzzer error record to ${ file }: ${ getErrorDetails(writeError) }`)
    }
}
