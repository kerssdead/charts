import Chart from '@/Chart'
import noop from '@/helpers/Noop'
import { Tag } from '@/static/Enums'
import type ChartOptions from '@/types/ChartOptions'

import { FakeElement, installFakeDocument } from './FakeDocument'

const mockApplies: unknown[] = []

jest.mock('@/renderer/Renderer', () => ({
    __esModule: true,
    default: class {
        apply(settings: { title?: string }) {
            mockApplies.push(settings)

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

const settings = { title: 'Chart', data: { values: [] } } as unknown as ChartOptions

const listeners = new Set<() => void>()

const fonts = {
    listeners,
    addEventListener: jest.fn((_type: string, listener: () => void) => listeners.add(listener)),
    removeEventListener: jest.fn((_type: string, listener: () => void) => listeners.delete(listener)),
}

const finishLoading = () => {
    fonts.listeners.forEach(listener => {
        listener()
    })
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
    mockApplies.length = 0
    fonts.listeners.clear()
    jest.clearAllMocks()

    Object.assign(document, { fonts })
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
})

describe('Reacting to loaded fonts', () => {
    it('Should listen for loaded fonts', () => {
        new Chart(host as unknown as HTMLElement, settings)

        expect(fonts.addEventListener)
            .toHaveBeenCalledWith('loadingdone', expect.any(Function))
    })

    it('Should rebuild text measurement context when fonts are loaded', () => {
        new Chart(host as unknown as HTMLElement, settings)

        finishLoading()

        const [initial, updated] = mockApplies as { textContext: unknown }[]

        expect([mockApplies.length, initial.textContext === updated.textContext])
            .toEqual([2, false])
    })

    it('Should not retry a failed chart when fonts are loaded', () => {
        jest.spyOn(console, 'error').mockImplementation(() => {
            noop()
        })

        new Chart(host as unknown as HTMLElement, { ...settings, title: 'Broken' })

        finishLoading()

        expect(mockApplies)
            .toHaveLength(1)
    })

    it('Should stop listening when destroyed', () => {
        const chart = new Chart(host as unknown as HTMLElement, settings)

        chart.destroy()
        finishLoading()

        expect([fonts.listeners.size, mockApplies.length])
            .toEqual([0, 1])
    })

    it('Should not fail when the document has no font loading support', () => {
        Object.assign(document, { fonts: undefined })

        expect(() => {
            new Chart(host as unknown as HTMLElement, settings).destroy()
        })
            .not.toThrow()
    })
})