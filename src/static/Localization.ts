export function localeCached<T>(create: (locale: string | undefined) => T): (locale?: string) => T {
    const values = new Map<string | undefined, T>()

    return (locale?: string): T => {
        if (!values.has(locale)) {
            values.set(locale, create(locale))
        }

        return values.get(locale) as T
    }
}