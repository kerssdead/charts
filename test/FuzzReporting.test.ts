import type { ReportActions, ReportBug, ReportIssue } from '../fuzz/reporting'
import { createIssueArgs, reportBugs } from '../fuzz/reporting'

const makeActions = (overrides: Partial<ReportActions> = {}): ReportActions => ({
    reopen: jest.fn(),
    create: jest.fn(() => 'https://github.com/kerssdead/charts/issues/1'),
    log: jest.fn(),
    logError: jest.fn(),
    ...overrides,
})

const bug = (signature: string): ReportBug => ({ signature, title: `Bug ${ signature }` })

describe('Reporting fuzz findings', () => {
    test('creates a GitHub issue with supported CLI fields', () => {
        expect(createIssueArgs('Chart error', 'report.md', 'fuzzer')).toEqual([
            'issue', 'create',
            '--title', 'Chart error',
            '--body-file', 'report.md',
            '--label', 'fuzzer',
        ])
    })

    test('reopens a closed issue with the matching signature', () => {
        const existing: ReportIssue[] = [{
            number: 42,
            state: 'CLOSED',
            body: '<!-- fuzz-signature: a1b2c3 -->',
        }]
        const actions = makeActions()

        expect(reportBugs([bug('a1b2c3')], existing, actions)).toBe(0)
        expect(actions.reopen).toHaveBeenCalledWith(42)
        expect(actions.create).not.toHaveBeenCalled()
    })

    test('continues creating reports after one create request fails', () => {
        const create = jest.fn()
            .mockImplementationOnce(() => {
                throw new Error('request rejected')
            })
            .mockReturnValueOnce('https://github.com/kerssdead/charts/issues/2')
        const actions = makeActions({ create })

        expect(reportBugs([bug('first'), bug('second')], [], actions)).toBe(1)
        expect(create).toHaveBeenCalledTimes(2)
        expect(actions.logError).toHaveBeenCalledWith(expect.stringContaining('request rejected'))
    })
})