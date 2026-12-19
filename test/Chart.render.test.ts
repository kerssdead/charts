import Chart from '@/Chart'
import noop from '@/helpers/Noop'
import { Tag } from '@/static/Enums'
import type ChartOptions from '@/types/ChartOptions'

import { FakeElement, installFakeDocument } from './FakeDocument'

const mockRendererCalls: string[] = []

jest.mock('@/renderer/Renderer', () => ({
    __esModule: true,
    default: class {
        apply() {
            mockRendererCalls.push('apply')
        }

        destroy() {
            mockRendererCalls.push('destroy')
        }

        suspend() {
            mockRendererCalls.push('suspend')
        }

        resume() {
            mockRendererCalls.push('resume')
        }

        render() {
            mockRendererCalls.push('render')
        }

        resize() {
            mockRendererCalls.push('resize')
        }
    },
}))

interface FakeObserver {
    callback: (entries: unknown[]) => void
    observe: jest.Mock
    disconnect: jest.Mock
}

let observer: FakeObserver | null = null

const settings = (contextMenu?: ChartOptions['contextMenu']) => {
    return { title: 'Working', data: { values: [] }, contextMenu } as unknown as ChartOptions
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

    observer = null

    Object.assign(globalThis, {
        window: { devicePixelRatio: 1, matchMedia: () => media },
        matchMedia: () => media,
        ResizeObserver: class {
            callback: (entries: unknown[]) => void

            observe = jest.fn()

            disconnect = jest.fn()

            constructor(callback: (entries: unknown[]) => void) {
                this.callback = callback
                observer = {
                    callback: this.callback,
                    observe: this.observe,
                    disconnect: this.disconnect,
                }
            }
        },
    })

    jest.spyOn(console, 'error').mockImplementation(() => {
        noop()
    })
    mockRendererCalls.length = 0
})

afterEach(() => {
    jest.restoreAllMocks()
})

const create = (initial: ChartOptions) => {
    return new Chart(host as unknown as HTMLElement, initial)
}

const canvas = () => {
    const canvas = host.elements.find(element => element.tagName === (Tag.Canvas as string))

    if (!canvas) {
        throw new Error('Chart canvas was not created')
    }

    return canvas
}

describe('Rendering chart', () => {
    it('Should render through the renderer', () => {
        const chart = create(settings())

        chart.render()

        expect(mockRendererCalls)
            .toContain('render')
    })

    it('Should not render after the chart is destroyed', () => {
        const chart = create(settings())

        chart.destroy()
        mockRendererCalls.length = 0

        chart.render()

        expect(mockRendererCalls)
            .not.toContain('render')
    })
})

describe('Destroying chart', () => {
    it('Should stop the renderer only once', () => {
        const chart = create(settings())

        chart.destroy()
        chart.destroy()

        expect(mockRendererCalls.filter(call => call === 'destroy'))
            .toHaveLength(1)
    })
})

describe('Suspending chart', () => {
    it('Should suspend the renderer when the canvas is detached', () => {
        const chart = create(settings())

        canvas().remove()
        observer?.callback([])

        expect(mockRendererCalls)
            .toContain('suspend')
        expect(chart)
            .toBeDefined()
    })

    it('Should resume the renderer when the canvas is attached again', () => {
        create(settings())
        const target = canvas()

        target.remove()
        observer?.callback([])

        host.appendChild(target)
        observer?.callback([])

        expect(mockRendererCalls.filter(call => call === 'resume'))
            .toHaveLength(1)
        expect(mockRendererCalls.filter(call => call === 'suspend'))
            .toHaveLength(1)
    })
})

describe('Resizing chart', () => {
    it('Should let renderer resize own the frame update', () => {
        create(settings())

        observer?.callback([{ target: host, contentRect: { width: 100, height: 50 } }])

        expect(mockRendererCalls)
            .toContain('resize')
        expect(mockRendererCalls)
            .not.toContain('render')
    })
})

describe('Binding menu actions', () => {
    it('Should bind missing actions of context menu items', () => {
        const chart = create(settings([{ id: 'custom', text: 'Custom' }, { id: undefined, text: 'None' }]))

        chart.render()

        expect(mockRendererCalls)
            .toContain('render')
    })
})