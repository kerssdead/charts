export type KeyFlag = [key: string, flag: boolean | undefined]

export function mergeKeyFlags(flags: KeyFlag[], previous: Set<string>): Set<string> {
    const next = new Set<string>()

    for (const [key, isFlagSet] of flags) {
        if (isFlagSet ?? previous.has(key)) {
            next.add(key)
        }
    }

    return next
}

export function toggleKey(keys: Set<string>, key: string): void {
    if (!keys.delete(key)) {
        keys.add(key)
    }
}