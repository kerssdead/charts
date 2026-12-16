export type ReportIssue = {
    number: number
    state: string
    body: string | null
}

export type ReportBug = {
    signature: string
    title: string
}

export type ReportActions<T extends ReportBug = ReportBug> = {
    reopen: (number: number) => void
    create: (bug: T) => string
    log: (message: string) => void
    logError: (message: string) => void
}

export const createIssueArgs = (title: string, bodyFile: string, label: string) => [
    'issue', 'create',
    '--title', title,
    '--body-file', bodyFile,
    '--label', label
]

const getSignatures = (body: string | null) => {
    return [...(body || '').matchAll(/fuzz-signature: (\w+)/g)].map(match => match[1])
}

const getErrorMessage = (error: unknown) => error instanceof Error ? error.stack || error.message : String(error)

export const reportBugs = <T extends ReportBug>(bugs: Iterable<T>, issues: ReportIssue[], actions: ReportActions<T>) => {
    const known = new Map<string, ReportIssue>()

    for (const issue of issues) {
        for (const signature of getSignatures(issue.body)) {
            const existing = known.get(signature)

            if (!existing || (existing.state.toUpperCase() === 'CLOSED' && issue.state.toUpperCase() !== 'CLOSED'))
                known.set(signature, issue)
        }
    }

    let failures = 0

    for (const bug of bugs) {
        const issue = known.get(bug.signature)

        if (issue) {
            if (issue.state.toUpperCase() === 'CLOSED') {
                try {
                    actions.reopen(issue.number)
                    actions.log(`reopened #${ issue.number } for ${ bug.signature }: ${ bug.title }`)
                } catch (error) {
                    failures++
                    actions.logError(`failed to reopen #${ issue.number } for ${ bug.signature }: ${ getErrorMessage(error) }`)
                }
            } else {
                actions.log(`known #${ issue.number } ${ bug.signature }: ${ bug.title }`)
            }

            continue
        }

        try {
            actions.log(actions.create(bug))
        } catch (error) {
            failures++
            actions.logError(`failed to create ${ bug.signature }: ${ bug.title }: ${ getErrorMessage(error) }`)
        }
    }

    return failures
}
