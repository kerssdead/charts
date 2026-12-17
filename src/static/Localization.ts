import type { TextOverrides } from '@/static/TextResources'
import { setTextOverrides } from '@/static/TextResources'
import Translations from '@/static/Translations'

let locale: string | undefined

const resetCallbacks: (() => void)[] = []

export function getLocale(): string | undefined {
    return locale
}

function getTranslation(locale: string | undefined) {
    const tag = locale?.toLowerCase().replace('_', '-')

    return tag ? Translations[tag] ?? Translations[tag.split('-')[0]] : undefined
}

export function setLocalization(newLocale: string | undefined, strings: TextOverrides | undefined): void {
    setTextOverrides({ ...getTranslation(newLocale), ...strings })

    if (newLocale === locale) {
        return
    }

    locale = newLocale

    for (const reset of resetCallbacks) {
        reset()
    }
}

export function localeCached<T>(create: (locale: string | undefined) => T): () => T {
    let value: T | undefined

    resetCallbacks.push(() => value = undefined)

    return () => value ??= create(locale)
}