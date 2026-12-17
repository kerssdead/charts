import { execFileSync } from 'node:child_process'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'

describe('Logging top-level fuzzer errors', () => {
    test('writes startup errors with their full stack to the results file', () => {
        const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'charts-fuzz-error-'))
        const output = path.join(directory, 'nested', 'results.jsonl')
        const project = path.resolve(__dirname, '../fuzz')
        const script = path.resolve(__dirname, '../fuzz/fuzz.ts')
        let status: number | null = null

        try {
            execFileSync(process.execPath, ['-r', require.resolve('ts-node/register'), script], {
                cwd: path.resolve(__dirname, '..'),
                env: {
                    ...process.env,
                    BROWSER: 'invalid',
                    DURATION: '1',
                    OUT: output,
                    TS_NODE_PROJECT: path.join(project, 'tsconfig.json'),
                },
                stdio: 'pipe',
            })
        } catch (error) {
            status = (error as { status?: number }).status ?? null
        }

        try {
            expect(status).toBe(1)
            expect(fs.existsSync(output)).toBe(true)

            const record = JSON.parse(fs.readFileSync(output, 'utf8'))

            expect(record.fatal).toContain('Cannot read properties of undefined')
            expect(record.fatal).toContain('at main')
            expect(record.fatal.split('\n').length).toBeGreaterThan(6)
        } finally {
            fs.rmSync(directory, { recursive: true, force: true })
        }
    })
})