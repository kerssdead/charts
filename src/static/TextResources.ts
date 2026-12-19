import Translations from '@/static/Translations'

const DEFAULT_TEXTS = {
    exportPNG: 'Save as image...',

    decomposeToTable: 'Show as table...',

    reset: 'Reset',

    exportCSV: 'Save as table...',

    other: 'Other',

    noLabel: '(No label)',

    dataAsTable: 'Data as table',

    total: 'Total',

    noData: 'No data',

    somethingWentWrong: 'Something went wrong',

    noValue: '(no value)',

    value: 'Value',

    name: 'Name',

    share: 'Share',

    filter: 'Filter...',

    copy: 'Copy',

    copied: 'Copied',

    copyFailed: 'Copy failed',

    saveCsv: 'Save as CSV',

    close: 'Close',

    defaultImageName: 'chart',

    defaultTableName: 'table',

    max: 'Max',

    sortAscending: ' ▲',

    sortDescending: ' ▼',
}

type TextKey = keyof typeof DEFAULT_TEXTS

export type TextOverrides = Partial<Record<TextKey, string>>

export type TextResources = Readonly<Record<TextKey, string>>

function getTranslation(locale: string | undefined): TextOverrides | undefined {
    const tag = locale?.toLowerCase().replace('_', '-')

    return tag ? Translations[tag] ?? Translations[tag.split('-')[0]] : undefined
}

export function createTextResources(
    locale: string | undefined,
    strings: TextOverrides | undefined,
): TextResources {
    return { ...DEFAULT_TEXTS, ...getTranslation(locale), ...strings }
}

const DEFAULT_TEXT_RESOURCES = Object.freeze(createTextResources())

export default DEFAULT_TEXT_RESOURCES