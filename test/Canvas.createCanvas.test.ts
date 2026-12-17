import {
    createCanvas,
    getContext,
    isCanvasLike,
    onCanvasFactoryChange,
    setCanvasFactory,
} from '@/helpers/Canvas'
import { AriaRole, Attribute } from '@/static/Enums'

import { installFakeDocument } from './FakeDocument'

afterEach(() => {
    setCanvasFactory(null)

    for (const name of ['document', 'getComputedStyle']) {
        Reflect.deleteProperty((globalThis), name)
    }
})

describe('Creating canvas', () => {
    it('Should expose the canvas as an image', () => {
        installFakeDocument()

        expect(createCanvas().getAttribute(Attribute.Role))
            .toBe(AriaRole.Img)
    })
})

describe('Checking a canvas-like value', () => {
    it('Should accept an object with a getContext method', () => {
        expect(isCanvasLike({ getContext: () => null }))
            .toBe(true)
    })

    it('Should reject other values', () => {
        for (const value of [null, undefined, 'canvas', {}]) {
            expect(isCanvasLike(value))
                .toBe(false)
        }
    })
})

describe('Creating canvas with a factory', () => {
    it('Should call the factory with the size and no document', () => {
        const canvas = { width: 0, height: 0 } as HTMLCanvasElement
        const factory = jest.fn(() => canvas)

        setCanvasFactory(factory)

        expect(createCanvas(120, 80))
            .toBe(canvas)
        expect(factory)
            .toHaveBeenCalledWith(120, 80)
    })

    it('Should notify listeners only when the factory changes', () => {
        const listener = jest.fn()
        const factory = jest.fn(() => ({}) as HTMLCanvasElement)

        onCanvasFactoryChange(listener)
        setCanvasFactory(factory)

        expect(listener)
            .toHaveBeenCalledTimes(1)

        setCanvasFactory(factory)

        expect(listener)
            .toHaveBeenCalledTimes(1)
    })
})

describe('Getting a context with the read hint', () => {
    it('Should fall back without the hint when the hinted context is null', () => {
        const ctx = {}
        const getContextMock = jest.fn()
            .mockReturnValueOnce(null)
            .mockReturnValueOnce(ctx)
        const canvas = { getContext: getContextMock } as unknown as HTMLCanvasElement

        expect(getContext(canvas, true))
            .toBe(ctx)
        expect(getContextMock.mock.calls)
            .toEqual([['2d', { willReadFrequently: true }], ['2d']])
    })
})