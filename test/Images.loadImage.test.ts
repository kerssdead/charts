import type * as ImagesModule from '@/helpers/Images'
import noop from '@/helpers/Noop'

const IMAGE_URL = 'https://example.com/headless.png'

function createImage(width = 16, height = 16) {
    return { width, height, naturalWidth: width, naturalHeight: height } as unknown as CanvasImageSource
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

let resources: InstanceType<typeof ImagesModule.ImageResources>

let warn: jest.SpyInstance

beforeEach(() => {
    jest.resetModules()

    delete (globalThis as any).Image

    warn = jest.spyOn(console, 'warn').mockImplementation(() => {
        noop()
    })

    Images = jest.requireActual<typeof ImagesModule>('@/helpers/Images')
    resources = new Images.ImageResources()
})

afterEach(() => {
    resources.dispose()
    warn.mockRestore()

    delete (globalThis as any).Image
})

describe('Loading an image through a loader', () => {
    it('Should load without an Image implementation', async () => {
        const image = createImage()
        const loader = jest.fn(() => Promise.resolve(image))

        expect((globalThis as any).Image)
            .toBeUndefined()

        resources = new Images.ImageResources(loader)
        resources.getImage(IMAGE_URL)

        expect(loader)
            .toHaveBeenCalledWith(IMAGE_URL)

        await resources.waitForPendingImages()

        expect(resources.getImage(IMAGE_URL))
            .toBe(image)
        expect(resources.getImageDimensions(IMAGE_URL))
            .toEqual({ width: 16, height: 16 })
    })

    it('Should report pending images until they settle', async () => {
        const { promise, resolve } = deferred()

        resources = new Images.ImageResources(() => promise)
        resources.getImage(IMAGE_URL)

        expect(resources.hasPendingImages())
            .toBe(true)

        resolve(createImage())

        await resources.waitForPendingImages()

        expect(resources.hasPendingImages())
            .toBe(false)
    })

    it('Should notify listeners and then return the loaded image', async () => {
        const image = createImage()
        const listener = jest.fn()

        resources = new Images.ImageResources(() => Promise.resolve(image))
        resources.onImageLoad(listener)
        resources.getImage(IMAGE_URL)

        expect(resources.getImage(IMAGE_URL))
            .toBeNull()

        await resources.waitForPendingImages()

        expect(listener)
            .toHaveBeenCalledTimes(1)
        expect(resources.getImage(IMAGE_URL))
            .toBe(image)
    })

    it('Should warn once and settle when the loader rejects', async () => {
        resources = new Images.ImageResources(() => Promise.reject(new Error('failed')))

        expect(resources.getImage(IMAGE_URL))
            .toBeNull()

        await expect(resources.waitForPendingImages())
            .resolves.toBeUndefined()

        expect(resources.hasPendingImages())
            .toBe(false)
        expect(warn)
            .toHaveBeenCalledTimes(1)
        expect(resources.getImage(IMAGE_URL))
            .toBeNull()
    })

    it('Should clear pending state when the loader throws synchronously', () => {
        resources = new Images.ImageResources(() => {
            throw new Error('failed')
        })

        expect(() => resources.getImage(IMAGE_URL))
            .toThrow('failed')
        expect(resources.hasPendingImages())
            .toBe(false)
    })

    it('Should stop waiting for pending images when disposed', async () => {
        let resolve!: (image: CanvasImageSource) => void
        resources = new Images.ImageResources(() => new Promise(done => resolve = done))
        resources.getImage('pending.png')

        const ready = resources.waitForPendingImages()
        resources.dispose()

        await expect(ready)
            .resolves.toBeUndefined()

        resolve({ width: 10, height: 10 } as unknown as CanvasImageSource)
    })

    it('Should handle subscriptions made after disposal', () => {
        const resources = new Images.ImageResources()
        const onLoad = jest.fn()
        const onSettled = jest.fn()
        const onDispose = jest.fn()

        resources.dispose()
        resources.onImageLoad(onLoad)()
        resources.onImageSettled(onSettled)()
        resources.onDispose(onDispose)()

        expect([onLoad, onSettled, onDispose].map(listener => listener.mock.calls.length))
            .toEqual([0, 0, 1])
    })
})