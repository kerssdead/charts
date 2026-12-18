import type * as ImagesModule from '@/helpers/Images'
import noop from '@/helpers/Noop'
import { ImageCrossOrigin } from '@/static/Enums'

const RETRY_DELAY = 30000

const IMAGE_URL = 'https://example.com/a.png'

class FakeImage {
    static created: FakeImage[] = []

    crossOrigin: string | null = null

    src = ''

    onload: (() => void) | null = null

    onerror: (() => void) | null = null

    constructor() {
        FakeImage.created.push(this)
    }

    static last() {
        return FakeImage.created[FakeImage.created.length - 1]
    }
}

let Images: typeof ImagesModule

let resources: InstanceType<typeof ImagesModule.ImageResources>

let warn: jest.SpyInstance

beforeEach(() => {
    jest.useFakeTimers({ now: 0 })
    jest.resetModules()

    FakeImage.created = [];
    (globalThis as any).Image = FakeImage

    warn = jest.spyOn(console, 'warn').mockImplementation(() => {
        noop()
    })

    Images = jest.requireActual<typeof ImagesModule>('@/helpers/Images')
    resources = new Images.ImageResources()
})

afterEach(() => {
    delete (globalThis as any).Image
    resources.dispose()

    warn.mockRestore()
    jest.useRealTimers()
})

const fail = () => FakeImage.last().onerror?.()

describe('Getting an image', () => {
    it('Should return null while loading and the image once loaded', () => {
        expect(resources.getImage(IMAGE_URL))
            .toBeNull()

        FakeImage.last().onload?.()

        expect(resources.getImage(IMAGE_URL))
            .toBe(FakeImage.last())
    })

    it('Should request each url once while it is loading', () => {
        resources.getImage(IMAGE_URL)
        resources.getImage(IMAGE_URL)

        expect(FakeImage.created.map(image => image.src))
            .toEqual([IMAGE_URL])
    })

    it('Should notify load listeners', () => {
        const listener = jest.fn()

        resources.onImageLoad(listener)
        resources.getImage(IMAGE_URL)
        FakeImage.last().onload?.()

        expect(listener)
            .toHaveBeenCalledTimes(1)
    })

    it('Should load without CORS by default when the CORS request fails', () => {
        resources.getImage(IMAGE_URL)
        fail()
        FakeImage.last().onload?.()

        expect(FakeImage.created.map(image => image.crossOrigin))
            .toEqual([ImageCrossOrigin.Anonymous, null])
        expect(resources.getImage(IMAGE_URL))
            .toBe(FakeImage.last())
        expect(warn)
            .not.toHaveBeenCalled()
    })

    it('Should not fall back when the mode is set explicitly', () => {
        resources.getImage(IMAGE_URL, ImageCrossOrigin.Anonymous)
        fail()

        expect(FakeImage.created.length)
            .toBe(1)
        expect(warn.mock.calls[0].join(' '))
            .toContain('CORS')
    })

    it('Should load without the crossOrigin attribute in None mode', () => {
        resources.getImage(IMAGE_URL, ImageCrossOrigin.None)

        expect(FakeImage.last().crossOrigin)
            .toBeNull()
    })

    it('Should warn without a CORS hint when the fallback also fails', () => {
        resources.getImage(IMAGE_URL)
        fail()
        fail()

        expect(warn.mock.calls)
            .toEqual([['OCharts: image failed to load:', IMAGE_URL]])
    })

    it('Should not retry a failed image before the delay', () => {
        resources.getImage(IMAGE_URL, ImageCrossOrigin.None)
        fail()
        jest.setSystemTime(RETRY_DELAY - 1)

        expect(resources.getImage(IMAGE_URL, ImageCrossOrigin.None))
            .toBeNull()
        expect(FakeImage.created.length)
            .toBe(1)
    })

    it('Should retry a failed image after the delay', () => {
        resources.getImage(IMAGE_URL, ImageCrossOrigin.None)
        fail()
        jest.setSystemTime(RETRY_DELAY)
        resources.getImage(IMAGE_URL, ImageCrossOrigin.None)
        FakeImage.last().onload?.()

        expect(resources.getImage(IMAGE_URL, ImageCrossOrigin.None))
            .toBe(FakeImage.last())
        expect(FakeImage.created.length)
            .toBe(2)
    })

    it('Should warn once per url and mode', () => {
        resources.getImage(IMAGE_URL, ImageCrossOrigin.None)
        fail()
        jest.setSystemTime(RETRY_DELAY)
        resources.getImage(IMAGE_URL, ImageCrossOrigin.None)
        fail()
        resources.getImage(IMAGE_URL, ImageCrossOrigin.Anonymous)
        fail()

        expect(warn)
            .toHaveBeenCalledTimes(2)
    })

    it('Should cache each mode separately', () => {
        resources.getImage(IMAGE_URL, ImageCrossOrigin.None)
        FakeImage.last().onload?.()
        resources.getImage(IMAGE_URL, ImageCrossOrigin.Anonymous)

        expect(FakeImage.created.map(image => image.crossOrigin))
            .toEqual([null, ImageCrossOrigin.Anonymous])
        expect(resources.getImage(IMAGE_URL, ImageCrossOrigin.Anonymous))
            .toBeNull()
    })

    it('Should return null without an Image implementation', () => {
        delete (globalThis as any).Image

        expect(resources.getImage(IMAGE_URL))
            .toBeNull()
    })
})