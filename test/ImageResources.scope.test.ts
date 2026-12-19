import type { ImageLoader } from '@/helpers/Images'
import { ImageResources } from '@/helpers/Images'
import noop from '@/helpers/Noop'

const createDeferredLoader = () => {
    let resolve: (image: CanvasImageSource) => void = noop
    const imageLoader: jest.MockedFunction<ImageLoader> = jest.fn(() => new Promise(done => resolve = done))

    return {
        imageLoader,
        resolve: (image: CanvasImageSource) => {
            resolve(image)
        },
    }
}

describe('Scoping image resources', () => {
    it('Should keep images and pending work isolated between different loaders', async () => {
        const first = createDeferredLoader()
        const second = createDeferredLoader()
        const firstResources = new ImageResources(first.imageLoader)
        const secondResources = new ImageResources(second.imageLoader)
        const firstImage = { width: 10, height: 10 } as unknown as CanvasImageSource
        const secondImage = { width: 20, height: 20 } as unknown as CanvasImageSource

        firstResources.getImage('same.png')
        secondResources.getImage('same.png')

        const firstReady = firstResources.waitForPendingImages()

        first.resolve(firstImage)
        await firstReady

        expect([
            first.imageLoader.mock.calls,
            second.imageLoader.mock.calls,
            firstResources.hasPendingImages(),
            secondResources.hasPendingImages(),
        ])
            .toEqual([[['same.png']], [['same.png']], false, true])

        second.resolve(secondImage)
        await secondResources.waitForPendingImages()

        expect([firstResources.getImage('same.png'), secondResources.getImage('same.png')])
            .toEqual([firstImage, secondImage])
    })

    it('Should share a cached image when resources use the same loader', async () => {
        const deferred = createDeferredLoader()
        const first = new ImageResources(deferred.imageLoader)
        const second = new ImageResources(deferred.imageLoader)
        const image = { width: 10, height: 10 } as unknown as CanvasImageSource

        first.getImage('shared.png')
        second.getImage('shared.png')

        expect(deferred.imageLoader)
            .toHaveBeenCalledTimes(1)

        deferred.resolve(image)
        await Promise.all([first.waitForPendingImages(), second.waitForPendingImages()])

        expect([first.getImage('shared.png'), second.getImage('shared.png')])
            .toEqual([image, image])
        expect(first.getImageDimensions('shared.png'))
            .toEqual({ width: 10, height: 10 })
    })

    it('Should stop notifying a chart after its resources are disposed', async () => {
        const deferred = createDeferredLoader()
        const resources = new ImageResources(deferred.imageLoader)
        const listener = jest.fn()
        const image = { width: 10, height: 10 } as unknown as CanvasImageSource

        resources.onImageLoad(listener)
        resources.getImage('pending.png')
        resources.dispose()
        deferred.resolve(image)

        await Promise.resolve()

        expect([listener.mock.calls.length, resources.hasPendingImages(), resources.getImage('pending.png')])
            .toEqual([0, false, null])
    })
})