import {
    createCanvas,
    getContext,
    isCanvasLike,
} from '@/helpers/Canvas'
import { createDefaultCanvas } from '@/helpers/CanvasFactory'
import { AriaRole, Attribute } from '@/static/Enums'

import { installFakeDocument } from './FakeDocument'

afterEach(() => {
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

    it('Should default canvas dimensions to zero', () => {
        installFakeDocument()

        const canvas = createDefaultCanvas()

        expect([canvas.width, canvas.height])
            .toEqual([0, 0])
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