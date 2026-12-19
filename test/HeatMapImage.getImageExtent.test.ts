import { ImageCrossOrigin } from '@/static/Enums'
import type ImageDimensionsProvider from '@/types/ImageDimensionsProvider'

type Listener = () => void

interface TestResources {
    isActive: boolean
    getImageDimensions: jest.Mock
    onImageSettled: jest.Mock
    onDispose: jest.Mock
}

const load = () => {
    jest.resetModules()

    const listeners: Listener[] = []
    const disposeListeners: Listener[] = []
    const resources = {
        isActive: true,
        getImageDimensions: jest.fn(),
        onImageSettled: jest.fn((listener: Listener) => {
            listeners.push(listener)

            return () => listeners.splice(listeners.indexOf(listener), 1)
        }),
        onDispose: jest.fn((listener: Listener) => {
            disposeListeners.push(listener)

            return () => disposeListeners.splice(disposeListeners.indexOf(listener), 1)
        }),
    }

    resources.getImageDimensions.mockReturnValue(null)

    const { getImageExtent } = jest.requireActual('@/render/heatMap/HeatMapImage')

    return { getImageExtent, resources, listeners, disposeListeners }
}

const request = (url: string, owner: object, resources: TestResources, onLoad?: () => void) => {
    return {
        url,
        crossOrigin: ImageCrossOrigin.Anonymous,
        owner,
        onLoad,
        resources: resources as unknown as ImageDimensionsProvider,
    }
}

describe('Getting the extent of an image', () => {
    afterEach(() => jest.useRealTimers())

    it('Should give the natural size of a loaded image', () => {
        const { getImageExtent, resources } = load()

        resources.getImageDimensions.mockReturnValue({ width: 640, height: 480 })

        expect(getImageExtent(request('a.png', {}, resources, jest.fn())))
            .toEqual({ width: 640, height: 480 })
    })

    it('Should ask for the image with the given cross origin', () => {
        const { getImageExtent, resources } = load()

        getImageExtent(request('a.png', {}, resources))

        expect(resources.getImageDimensions)
            .toHaveBeenCalledWith('a.png', ImageCrossOrigin.Anonymous)
    })

    it('Should give nothing while the image is loading', () => {
        const { getImageExtent, resources } = load()

        expect(getImageExtent(request('a.png', {}, resources, jest.fn())))
            .toBeNull()
    })

    it('Should not listen when nobody wants to know about the load', () => {
        const { getImageExtent, listeners, resources } = load()

        getImageExtent(request('a.png', {}, resources))

        expect(listeners)
            .toHaveLength(0)
    })

    it('Should call back once after the image has loaded', async () => {
        const { getImageExtent, resources, listeners } = load()
        const onLoad = jest.fn()

        getImageExtent(request('a.png', {}, resources, onLoad))

        resources.getImageDimensions.mockReturnValue({ width: 1, height: 1 })
        listeners.forEach(listener => {
            listener()
        })

        expect(onLoad)
            .not.toHaveBeenCalled()

        await Promise.resolve()

        expect(onLoad)
            .toHaveBeenCalledTimes(1)
        expect(listeners)
            .toHaveLength(0)
    })

    it('Should call back every chart that waits for the same image', async () => {
        const { getImageExtent, resources, listeners } = load()
        const first = jest.fn()
        const second = jest.fn()

        getImageExtent(request('a.png', {}, resources, first))
        getImageExtent(request('a.png', {}, resources, second))

        resources.getImageDimensions.mockReturnValue({ width: 1, height: 1 })
        listeners.forEach(listener => {
            listener()
        })
        await Promise.resolve()

        expect(first)
            .toHaveBeenCalledTimes(1)
        expect(second)
            .toHaveBeenCalledTimes(1)
    })

    it('Should call a callback shared by several panels once', async () => {
        const { getImageExtent, resources, listeners } = load()
        const shared = jest.fn()

        getImageExtent(request('a.png', {}, resources, shared))
        getImageExtent(request('a.png', {}, resources, shared))
        getImageExtent(request('b.png', {}, resources, shared))

        resources.getImageDimensions.mockReturnValue({ width: 1, height: 1 })
        listeners.forEach(listener => {
            listener()
        })
        await Promise.resolve()

        expect(shared)
            .toHaveBeenCalledTimes(1)
    })

    it('Should call only the latest callback of one owner', async () => {
        const { getImageExtent, resources, listeners } = load()
        const owner = {}
        const stale = jest.fn()
        const fresh = jest.fn()

        getImageExtent(request('a.png', owner, resources, stale))
        getImageExtent(request('a.png', owner, resources, fresh))

        resources.getImageDimensions.mockReturnValue({ width: 1, height: 1 })
        listeners.forEach(listener => {
            listener()
        })
        await Promise.resolve()

        expect(stale)
            .not.toHaveBeenCalled()
        expect(fresh)
            .toHaveBeenCalledTimes(1)
    })

    it('Should wait until every waited image has loaded', async () => {
        const { getImageExtent, resources, listeners } = load()
        const onLoad = jest.fn()

        getImageExtent(request('a.png', {}, resources, onLoad))
        getImageExtent(request('b.png', {}, resources, onLoad))

        resources.getImageDimensions.mockImplementation((url: string) => url === 'a.png' ? { width: 1, height: 1 } : null)
        listeners.forEach(listener => {
            listener()
        })
        await Promise.resolve()

        expect(onLoad)
            .not.toHaveBeenCalled()

        resources.getImageDimensions.mockReturnValue({ width: 1, height: 1 })
        listeners.forEach(listener => {
            listener()
        })
        await Promise.resolve()

        expect(onLoad)
            .toHaveBeenCalledTimes(1)
    })

    it('Should not wait forever for an image that does not load', async () => {
        jest.useFakeTimers()

        const { getImageExtent, resources, listeners } = load()
        const onLoad = jest.fn()

        getImageExtent(request('a.png', {}, resources, onLoad))
        getImageExtent(request('broken.png', {}, resources, onLoad))

        resources.getImageDimensions.mockImplementation((url: string) => url === 'a.png' ? { width: 1, height: 1 } : null)
        listeners.forEach(listener => {
            listener()
        })
        jest.advanceTimersByTime(1500)
        await Promise.resolve()

        expect(onLoad)
            .toHaveBeenCalledTimes(1)
    })

    it('Should release waiting callbacks when the image resources are disposed', async () => {
        const { getImageExtent, resources, listeners, disposeListeners } = load()
        const onLoad = jest.fn()

        getImageExtent(request('a.png', {}, resources, onLoad))
        resources.isActive = false
        disposeListeners.forEach(listener => {
            listener()
        })
        listeners.forEach(listener => {
            listener()
        })
        await Promise.resolve()

        expect(listeners)
            .toEqual([])
        expect(onLoad)
            .not.toHaveBeenCalled()
    })

    it('Should skip callbacks when resources are disposed before the queued callback runs', async () => {
        const { getImageExtent, resources, listeners } = load()
        const onLoad = jest.fn()

        getImageExtent(request('a.png', {}, resources, onLoad))
        resources.getImageDimensions.mockReturnValue({ width: 1, height: 1 })
        listeners.forEach(listener => {
            listener()
        })
        resources.isActive = false

        await Promise.resolve()

        expect(onLoad)
            .not.toHaveBeenCalled()
    })

    it('Should cancel the wait timer when disposed', () => {
        jest.useFakeTimers()

        const { getImageExtent, resources, listeners, disposeListeners } = load()

        getImageExtent(request('loaded.png', {}, resources, jest.fn()))
        getImageExtent(request('pending.png', {}, resources, jest.fn()))
        resources.getImageDimensions.mockImplementation((url: string) => url === 'loaded.png' ? { width: 1, height: 1 } : null)
        listeners.forEach(listener => {
            listener()
        })

        expect(jest.getTimerCount())
            .toBe(1)

        disposeListeners.forEach(listener => {
            listener()
        })

        expect(jest.getTimerCount())
            .toBe(0)
    })
})