import type * as TextModule from '@/helpers/Text'

const load = () => {
    let text!: typeof TextModule

    jest.isolateModules(() => {
        text = jest.requireActual<typeof TextModule>('@/helpers/Text')
    })

    return text
}

afterEach(() => {
    delete (globalThis as Record<string, unknown>).document
})

describe('Getting scratch context', () => {
    it('Should create the context once without changing its drawing state', () => {
        const ctx = { font: '16px test-font' }
        const getContext = jest.fn(() => ctx)

        Object.assign(globalThis, {
            document: { createElement: () => ({ style: {}, setAttribute: jest.fn(), getContext }) },
        })

        const { scratchContext } = load()

        expect(scratchContext())
            .toBe(scratchContext())
        expect(getContext)
            .toHaveBeenCalledTimes(1)
        expect(ctx.font)
            .toBe('16px test-font')
    })

    it('Should create a one pixel canvas', () => {
        const canvas = {
            width: 300,
            height: 150,
            style: {},
            setAttribute: jest.fn(),
            getContext: () => ({ font: '' }),
        }

        Object.assign(globalThis, { document: { createElement: () => canvas } })

        load().scratchContext()

        expect([canvas.width, canvas.height])
            .toEqual([1, 1])
    })

    it('Should fail when the canvas has no context', () => {
        Object.assign(globalThis, {
            document: { createElement: () => ({ style: {}, setAttribute: jest.fn(), getContext: () => null }) },
        })

        expect(() => load().scratchContext())
            .toThrow()
    })

    it('Should cache scratch contexts independently by canvas factory', () => {
        const firstContext = { font: 'first' }
        const secondContext = { font: 'second' }
        const firstFactory = jest.fn(() => ({ getContext: () => firstContext }) as unknown as HTMLCanvasElement)
        const secondFactory = jest.fn(() => ({ getContext: () => secondContext }) as unknown as HTMLCanvasElement)
        const { resetScratchContext, scratchContext } = load()

        expect([scratchContext(firstFactory), scratchContext(firstFactory), scratchContext(secondFactory)])
            .toEqual([firstContext, firstContext, secondContext])
        expect([firstFactory, secondFactory].map(factory => factory.mock.calls.length))
            .toEqual([1, 1])

        resetScratchContext(firstFactory)

        expect(scratchContext(firstFactory))
            .toBe(firstContext)
        expect(firstFactory)
            .toHaveBeenCalledTimes(2)
    })

    it('Should reset the default scratch context', () => {
        const ctx = { font: '16px test-font' }
        const getContext = jest.fn(() => ctx)

        Object.assign(globalThis, {
            document: { createElement: () => ({ style: {}, setAttribute: jest.fn(), getContext }) },
        })

        const { resetScratchContext, scratchContext } = load()

        scratchContext()
        resetScratchContext()
        scratchContext()

        expect(getContext)
            .toHaveBeenCalledTimes(2)
    })
})