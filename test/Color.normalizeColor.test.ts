import { adjustColor, normalizeColor } from '@/helpers/Color'

const VARIABLES: Record<string, string> = { '--accent': ' #ff0000 ', '--unset': '' }

let style = ''

const context = {
    get fillStyle() {
        return style
    },

    set fillStyle(value: string) {
        style = value
    },

    clearRect: jest.fn(),

    fillRect: jest.fn(),

    getImageData: jest.fn(() => ({ data: [255, 0, 0, 255] })),
}

describe('Normalizing color', () => {
    beforeEach(() => {
        (globalThis as any).document = {
            documentElement: {},
            createElement: () => ({ style: {}, setAttribute: jest.fn(), getContext: () => context }),
        };
        (globalThis as any).getComputedStyle = () => ({ getPropertyValue: (name: string) => VARIABLES[name] ?? '' })
    })

    afterEach(() => {
        delete (globalThis as any).document
        delete (globalThis as any).getComputedStyle
    })

    it('Should resolve css variables', () => {
        expect(normalizeColor('var(--accent)')).toBe('#ff0000')
        expect(normalizeColor(' var( --accent ) ')).toBe('#ff0000')
        expect(normalizeColor('--accent')).toBe('#ff0000')
    })

    it('Should use fallback when css variable is not set', () => {
        expect(normalizeColor('var(--unset, #00ff00)')).toBe('#00ff00')
    })

    it('Should keep hex colors as is', () => {
        expect(normalizeColor('#abc')).toBe('#aabbcc')
    })
})

describe('Normalizing unset variable', () => {
    beforeEach(() => {
        (globalThis as any).document = {
            documentElement: {},
            createElement: () => ({ style: {}, setAttribute: jest.fn(), getContext: () => context }),
        };
        (globalThis as any).getComputedStyle = () => ({ getPropertyValue: () => '' })
    })

    afterEach(() => {
        delete (globalThis as any).document
        delete (globalThis as any).getComputedStyle
    })

    it('Should keep the variable as the color when it has no value and no fallback', () => {
        expect(normalizeColor('var(--missing)'))
            .toBe('#ff0000')
        expect(style)
            .toBe('var(--missing)')
    })
})

describe('Normalizing variables without a style environment', () => {
    afterEach(() => {
        delete (globalThis as any).document
        delete (globalThis as any).getComputedStyle
    })

    it('Should use a fallback or preserve the variable when styles are unavailable', () => {
        let fillStyle = ''
        const ctx = {
            get fillStyle() {
                return fillStyle
            },
            set fillStyle(value: string) {
                fillStyle = value
            },
            clearRect: jest.fn(),
            fillRect: jest.fn(),
            getImageData: jest.fn(() => ({ data: [0, 0, 0, 255] })),
        }
        const factory = () => ({ getContext: () => ctx }) as unknown as HTMLCanvasElement

        expect(normalizeColor('var(--accent, #00ff00)'))
            .toBe('#00ff00')
        normalizeColor('var(--accent)', undefined, factory)

        expect(fillStyle)
            .toBe('var(--accent)')
    })
})

describe('Normalizing named colors', () => {
    beforeEach(() => {
        (globalThis as any).document = {
            documentElement: {},
            createElement: () => ({ style: {}, setAttribute: jest.fn(), getContext: () => context }),
        }
    })

    afterEach(() => {
        delete (globalThis as any).document
    })

    it('Should normalize rgb colors', () => {
        expect(normalizeColor('rgb(255, 0, 0)'))
            .toBe('#ff0000')
    })

    it('Should normalize rgba colors with alpha', () => {
        expect(normalizeColor('rgba(255, 0, 0, 0.5)'))
            .toBe('#ff000080')
    })

    it('Should read the pixel when the browser keeps the color name', () => {
        expect(normalizeColor('red'))
            .toBe('#ff0000')
        expect(context.clearRect)
            .toHaveBeenCalledWith(0, 0, 1, 1)
        expect(context.fillRect)
            .toHaveBeenCalledWith(0, 0, 1, 1)
    })

    it('Should keep alpha when the pixel is translucent', () => {
        context.getImageData.mockReturnValueOnce({ data: [255, 0, 0, 128] })

        expect(normalizeColor('red'))
            .toBe('#ff000080')
    })

    it('Should return the browser style when it is already a hex color', () => {
        expect(normalizeColor('#12'))
            .toBe('#12')
    })
})

describe('Adjusting color', () => {
    beforeEach(() => {
        (globalThis as any).document = {
            documentElement: {},
            createElement: () => ({ style: {}, setAttribute: jest.fn(), getContext: () => context }),
        }
    })

    afterEach(() => {
        delete (globalThis as any).document
    })

    it('Should keep colors that cannot be parsed', () => {
        expect(adjustColor('red', 10))
            .toBe('red')
    })
})