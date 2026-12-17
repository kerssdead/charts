import type * as ImagesModule from '@/helpers/Images'
import noop from '@/helpers/Noop'

const IMAGE_URL = 'https://example.com/headless.png'

function createImage(width = 16, height = 16) {
    return { width, height, naturalWidth: width, naturalHeight: height } as CanvasImageSource
}

function deferred() {
    let resolve: (image: CanvasImageSource) => void = () => {
        noop()
    }

    const promise = new Promise<CanvasImageSource>(done => resolve = done)

    return { promise, resolve: (image: CanvasImageSource) => {
        resolve(image)
    } }
}

let Images: typeof ImagesModule

let warn: jest.SpyInstance

beforeEach(() => {
    jest.resetModules()

    delete (globalThis as any).Image

    warn = jest.spyOn(console, 'warn').mockImplementation(() => {
        noop()
    })

    Images = jest.requireActual<typeof ImagesModule>('@/helpers/Images')
})

afterEach(() => {
    Images.setImageLoader(null)

    warn.mockRestore()

    delete (globalThis as any).Image
})

describe('Loading an image through a loader', () => {
    it('Should load without an Image implementation', async () => {
        const image = createImage()
        const loader = jest.fn(() => Promise.resolve(image))

        expect((globalThis as any).Image)
            .toBeUndefined()

        Images.setImageLoader(loader)
        Images.getImage(IMAGE_URL)

        expect(loader)
            .toHaveBeenCalledWith(IMAGE_URL)

        await Images.waitForPendingImages()

        expect(Images.getImage(IMAGE_URL))
            .toBe(image)
    })

    it('Should report pending images until they settle', async () => {
        const { promise, resolve } = deferred()

        Images.setImageLoader(() => promise)
        Images.getImage(IMAGE_URL)

        expect(Images.hasPendingImages())
            .toBe(true)

        resolve(createImage())

        await Images.waitForPendingImages()

        expect(Images.hasPendingImages())
            .toBe(false)
    })

    it('Should notify listeners and then return the loaded image', async () => {
        const image = createImage()
        const listener = jest.fn()

        Images.setImageLoader(() => Promise.resolve(image))
        Images.onImageLoad(listener)
        Images.getImage(IMAGE_URL)

        expect(Images.getImage(IMAGE_URL))
            .toBeNull()

        await Images.waitForPendingImages()

        expect(listener)
            .toHaveBeenCalledTimes(1)
        expect(Images.getImage(IMAGE_URL))
            .toBe(image)
    })

    it('Should warn once and settle when the loader rejects', async () => {
        Images.setImageLoader(() => Promise.reject(new Error('failed')))

        expect(Images.getImage(IMAGE_URL))
            .toBeNull()

        await expect(Images.waitForPendingImages())
            .resolves.toBeUndefined()

        expect(Images.hasPendingImages())
            .toBe(false)
        expect(warn)
            .toHaveBeenCalledTimes(1)
        expect(Images.getImage(IMAGE_URL))
            .toBeNull()
    })
})