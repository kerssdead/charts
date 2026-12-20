import Chart from '@/Chart'
import { ImageResources } from '@/helpers/Images'
import noop from '@/helpers/Noop'
import { ChartType, Tag } from '@/static/Enums'
import TextResources from '@/static/TextResources'
import { SYSTEM_FONT_FAMILY } from '@/static/Typography'
import type ChartOptions from '@/types/ChartOptions'
import type ChartSettings from '@/types/ChartSettings'

import { FakeElement, installFakeDocument } from './FakeDocument'

const BROKEN_TITLE = 'Broken'

const mockThemeGetters: (() => { isDark: boolean })[] = []

const mockAppliedSettings: ChartSettings[] = []

jest.mock('@/renderer/Renderer', () => ({
    __esModule: true,
    default: class {
        constructor(
            _canvas: unknown,
            _viewState: unknown,
            theme: { getPalette: () => { isDark: boolean } },
        ) {
            mockThemeGetters.push(theme.getPalette)
        }

        apply(settings: ChartSettings) {
            mockAppliedSettings.push(settings)

            if (settings.title === 'Broken') {
                throw new Error('Broken')
            }
        }

        destroy() {
            noop()
        }

        suspend() {
            noop()
        }

        resume() {
            noop()
        }

        render() {
            noop()
        }

        resize() {
            noop()
        }
    },
}))

const settings = (title: string, onError?: ChartOptions['onError']) => {
    return { title, data: { values: [] }, onError } as unknown as ChartOptions
}

let host: FakeElement

beforeEach(() => {
    const body = installFakeDocument()
    const media = { matches: false, addEventListener() {
        noop()
    }, removeEventListener() {
        noop()
    } }

    host = new FakeElement(Tag.Div)
    body.appendChild(host)
    mockThemeGetters.length = 0
    mockAppliedSettings.length = 0

    Object.assign(globalThis, {
        window: { devicePixelRatio: 1, matchMedia: () => media },
        matchMedia: () => media,
        ResizeObserver: class {
            observe() {
                noop()
            }

            disconnect() {
                noop()
            }
        },
    })

    jest.spyOn(console, 'error').mockImplementation(() => {
        noop()
    })
})

afterEach(() => {
    jest.restoreAllMocks()
})

const create = (initial: ChartOptions) => {
    return new Chart(host as unknown as HTMLElement, initial)
}

const children = () => host.elements.map(element => element.tagName)

describe('Applying settings', () => {
    it('Should read data mutated in place when the same options object is applied', () => {
        const point = { x: 'A', y: 1 }
        const options = {
            data: { xType: 'text', values: [{ type: 'line', label: 'Line', values: [point] }] },
        } as unknown as ChartOptions
        const chart = create(options)

        point.y = 7
        chart.applySettings(options)

        const firstData = mockAppliedSettings[0].charts[0].data as { values: { values: { y: number }[] }[] }
        const nextData = mockAppliedSettings.at(-1)?.charts[0].data as { values: { values: { y: number }[] }[] }

        expect([firstData.values[0].values[0].y, nextData.values[0].values[0].y, point.y])
            .toEqual([1, 7, 7])
    })

    it('Should dispose image resources when settings normalization fails', () => {
        const dispose = jest.spyOn(ImageResources.prototype, 'dispose')
        const chart = create({
            type: ChartType.Pie,
            data: { values: [{ label: 'item', value: 1, color: 'red' }] },
            createCanvas: () => {
                throw new Error('Canvas creation failed')
            },
        } as unknown as ChartOptions)

        expect(dispose)
            .toHaveBeenCalledTimes(1)

        chart.destroy()

        expect(dispose)
            .toHaveBeenCalledTimes(1)
    })

    it('Should recover when the chart failed to create', () => {
        const chart = create(settings(BROKEN_TITLE))

        chart.applySettings(settings('Fixed'))

        expect(children())
            .toEqual([Tag.Canvas, Tag.Span])
    })

    it('Should recover when previous settings failed', () => {
        const chart = create(settings('Working'))

        chart.applySettings(settings(BROKEN_TITLE))
        chart.applySettings(settings('Fixed'))

        expect(children())
            .toEqual([Tag.Canvas, Tag.Span])
    })

    it('Should show one error message when recovery fails again', () => {
        const chart = create(settings(BROKEN_TITLE))

        chart.applySettings(settings(BROKEN_TITLE))

        expect(children())
            .toEqual([Tag.Div])
        expect(host.text)
            .toBe(TextResources.somethingWentWrong)
    })

    it('Should recover without an error message when onError applies fixed settings', () => {
        const chart: Chart = create(settings('Working'))

        chart.applySettings(settings(BROKEN_TITLE, () => {
            chart.applySettings(settings('Fixed'))
        }))

        expect(children())
            .toEqual([Tag.Canvas, Tag.Span])
    })

    it('Should not show an error message when onError destroys the chart', () => {
        const chart: Chart = create(settings('Working'))

        chart.applySettings(settings(BROKEN_TITLE, () => {
            chart.destroy()
        }))

        expect(children())
            .toEqual([])
    })

    it('Should refresh the chart palette when settings are applied', () => {
        let isDark = false
        const chart = create({
            title: 'Working',
            data: { values: [] },
            isDarkThemeFunction: () => isDark,
        })

        isDark = true
        chart.applySettings({
            title: 'Working',
            data: { values: [] },
            isDarkThemeFunction: () => isDark,
        })

        expect(mockThemeGetters.at(-1)?.().isDark)
            .toBe(true)
    })

    it('Should do nothing after the chart is destroyed', () => {
        const chart = create(settings(BROKEN_TITLE))

        chart.destroy()
        chart.applySettings(settings('Fixed'))

        expect(children())
            .toEqual([])
    })

    it('Should apply locale and custom strings', () => {
        const chart = create(settings('Working'))

        chart.applySettings({ ...settings('Working'), locale: 'fr', strings: { copy: 'Dupliquer' } })

        const textContext = mockAppliedSettings.at(-1)?.textContext

        expect([textContext?.resources.reset, textContext?.resources.copy, textContext?.locale])
            .toEqual(['Réinitialiser', 'Dupliquer', 'fr'])
    })

    it('Should reset locale when it is removed from settings', () => {
        const chart = create({ ...settings('Working'), locale: 'fr' })

        chart.applySettings(settings('Working'))

        const textContext = mockAppliedSettings.at(-1)?.textContext

        expect([textContext?.resources.reset, textContext?.locale])
            .toEqual(['Reset', undefined])
    })

    it('Should use the font family from settings', () => {
        create({ ...settings('Working'), fontFamily: 'Georgia' })

        expect(mockAppliedSettings.at(-1)?.textContext?.fontFamily)
            .toBe('Georgia')
    })

    it('Should inherit the host font family when settings have none', () => {
        Object.assign(globalThis, { getComputedStyle: () => ({ fontFamily: '"Inter", sans-serif' }) })

        create(settings('Working'))

        expect(mockAppliedSettings.at(-1)?.textContext?.fontFamily)
            .toBe('"Inter", sans-serif')
    })

    it('Should prefer the font family from settings over the host font', () => {
        Object.assign(globalThis, { getComputedStyle: () => ({ fontFamily: 'Inter' }) })

        create({ ...settings('Working'), fontFamily: 'Georgia' })

        expect(mockAppliedSettings.at(-1)?.textContext?.fontFamily)
            .toBe('Georgia')
    })

    it('Should use the system font family when the host has none', () => {
        create(settings('Working'))

        expect(mockAppliedSettings.at(-1)?.textContext?.fontFamily)
            .toBe(SYSTEM_FONT_FAMILY)
    })

    it('Should isolate text settings between chart instances', () => {
        const first = create({ ...settings('First'), locale: 'fr', strings: { reset: 'Effacer' }, fontFamily: 'Georgia' })
        const firstContext = mockAppliedSettings.at(-1)?.textContext
        const secondHost = new FakeElement(Tag.Div)

        ;(document.body as unknown as FakeElement).appendChild(secondHost)

        const second = new Chart(secondHost as unknown as HTMLElement, {
            ...settings('Second'),
            locale: 'de',
            strings: { reset: 'Leeren' },
            fontFamily: 'Inter',
        })
        const secondContext = mockAppliedSettings.at(-1)?.textContext

        first.applySettings({ ...settings('First'), locale: 'fr', strings: { reset: 'Nettoyer' }, fontFamily: 'Georgia' })

        expect([firstContext?.resources.reset, secondContext?.resources.reset, secondContext?.fontFamily])
            .toEqual(['Effacer', 'Leeren', 'Inter'])
        expect(mockAppliedSettings.at(-1)?.textContext?.resources.reset)
            .toBe('Nettoyer')

        first.destroy()
        second.render()

        expect(second.isInactive)
            .toBe(false)
    })
})