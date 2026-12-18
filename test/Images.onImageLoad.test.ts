import { ImageResources } from '@/helpers/Images'

class FakeImage {
    onload: (() => void) | null = null

    onerror: (() => void) | null = null

    crossOrigin = ''

    set src(_value: string) {
        this.onload?.()
    }
}

beforeEach(() => {
    Object.assign(globalThis, { Image: FakeImage })
})

afterEach(() => {
    delete (globalThis as Record<string, unknown>).Image
})

describe('Subscribing to image loads', () => {
    it('Should notify subscribed listeners', () => {
        const resources = new ImageResources()
        const listener = jest.fn()

        resources.onImageLoad(listener)
        resources.getImage('chart.png')

        expect(listener)
            .toHaveBeenCalledTimes(1)

        resources.dispose()
    })

    it('Should stop notifying unsubscribed listeners', () => {
        const resources = new ImageResources()
        const listener = jest.fn()

        const unsubscribe = resources.onImageLoad(listener)

        unsubscribe()
        resources.getImage('other.png')

        expect(listener)
            .not.toHaveBeenCalled()

        resources.dispose()
    })
})