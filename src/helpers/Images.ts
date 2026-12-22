import noop from '@/helpers/Noop'
import type { ImageCrossOriginInput } from '@/static/Enums'
import { ImageCrossOrigin } from '@/static/Enums'
import type ImageDimensionsProvider from '@/types/ImageDimensionsProvider'
import type { ImageDimensions } from '@/types/ImageDimensionsProvider'

const IMAGE_RETRY_DELAY = 30000

export type ImageLoader = (src: string) => Promise<CanvasImageSource>

interface ImageEntry {
    image: CanvasImageSource | null
    failedAt: number | null
    pending: Promise<void> | null
}

interface ImageResult {
    image: CanvasImageSource | null
    pending: Promise<void> | null
}

class ImageCache {
    private readonly images = new Map<string, ImageEntry>()

    private readonly warnedKeys = new Set<string>()

    private readonly listeners = new Set<() => void>()

    private readonly settledListeners = new Set<() => void>()

    constructor(private readonly imageLoader: ImageLoader | null) {
    }

    getImage(url: string, crossOrigin: ImageCrossOriginInput): ImageResult {
        const key = `${ crossOrigin } ${ url }`
        const entry = this.images.get(key)

        if (entry && !this.canRetry(entry)) {
            return { image: entry.image, pending: entry.pending }
        }

        if (!this.imageLoader && typeof Image === 'undefined') {
            return { image: null, pending: null }
        }

        const nextEntry: ImageEntry = { image: null, failedAt: null, pending: null }

        this.images.set(key, nextEntry)
        this.load(key, url, crossOrigin, nextEntry)

        return { image: nextEntry.image, pending: nextEntry.pending }
    }

    onImageLoad(listener: () => void): () => void {
        this.listeners.add(listener)

        return () => this.listeners.delete(listener)
    }

    onImageSettled(listener: () => void): () => void {
        this.settledListeners.add(listener)

        return () => this.settledListeners.delete(listener)
    }

    private canRetry(entry: ImageEntry): boolean {
        return (entry.failedAt !== null) && Date.now() - entry.failedAt >= IMAGE_RETRY_DELAY
    }

    private load(key: string, url: string, crossOrigin: ImageCrossOriginInput, entry: ImageEntry): void {
        let complete!: () => void
        const pending = new Promise<void>(resolve => complete = resolve)

        entry.pending = pending

        const onLoad = (image: CanvasImageSource) => {
            entry.image = image
            entry.pending = null

            try {
                for (const listener of this.listeners) {
                    listener()
                }

                this.notifySettled()
            } finally {
                complete()
            }
        }
        const onError = () => {
            entry.failedAt = Date.now()
            entry.pending = null

            try {
                this.warnOnce(key, url, crossOrigin)
                this.notifySettled()
            } finally {
                complete()
            }
        }

        if (this.imageLoader) {
            try {
                this.imageLoader(url).then(onLoad, onError)
            } catch (error) {
                onError()
                throw error
            }

            return
        }

        const onCorsError = () => {
            this.request(url, ImageCrossOrigin.None, onLoad, onError)
        }

        if (crossOrigin === 'auto') {
            this.request(url, ImageCrossOrigin.Anonymous, onLoad, onCorsError)
        } else {
            this.request(url, crossOrigin, onLoad, onError)
        }
    }

    private request(
        url: string,
        crossOrigin: ImageCrossOriginInput,
        onLoad: (image: CanvasImageSource) => void,
        onError: () => void,
    ): void {
        const image = new Image()

        if (crossOrigin !== 'none') {
            image.crossOrigin = crossOrigin
        }

        image.onload = () => {
            onLoad(image)
        }
        image.onerror = onError
        image.src = url
    }

    private warnOnce(key: string, url: string, crossOrigin: ImageCrossOriginInput): void {
        if (this.warnedKeys.has(key)) {
            return
        }

        this.warnedKeys.add(key)

        if (crossOrigin === 'auto' || crossOrigin === 'none') {
            console.warn('OCharts: image failed to load:', url)
        } else {
            console.warn(
                'OCharts: image failed to load:',
                url,
                '- it may lack CORS headers; ImageCrossOrigin.Auto falls back to loading without them',
            )
        }
    }

    private notifySettled(): void {
        for (const listener of this.settledListeners) {
            listener()
        }
    }
}

const defaultCache = new ImageCache(null)

const caches = new WeakMap<ImageLoader, ImageCache>()

function getCache(loader: ImageLoader | null): ImageCache {
    if (!loader) {
        return defaultCache
    }

    let cache = caches.get(loader)

    if (!cache) {
        cache = new ImageCache(loader)
        caches.set(loader, cache)
    }

    return cache
}

export class ImageResources implements ImageDimensionsProvider {
    private readonly listeners = new Set<() => void>()

    private readonly settledListeners = new Set<() => void>()

    private readonly disposeListeners = new Set<() => void>()

    private readonly pending = new Set<Promise<void>>()

    private resolveDisposed!: () => void

    private readonly disposed = new Promise<void>(resolve => this.resolveDisposed = resolve)

    private removeCacheListener: (() => void) | null = null

    private removeSettledCacheListener: (() => void) | null = null

    private isDisposed = false

    private readonly cache: ImageCache

    constructor(loader: ImageLoader | null = null) {
        this.cache = getCache(loader)
    }

    get isActive(): boolean {
        return !this.isDisposed
    }

    getImage(url: string, crossOrigin: ImageCrossOriginInput = ImageCrossOrigin.Auto): CanvasImageSource | null {
        if (this.isDisposed) {
            return null
        }

        const result = this.cache.getImage(url, crossOrigin)

        if (result.pending) {
            this.track(result.pending)
        }

        return result.image
    }

    getImageDimensions(
        url: string,
        crossOrigin: ImageCrossOriginInput = ImageCrossOrigin.Auto,
    ): ImageDimensions | null {
        const image = this.getImage(url, crossOrigin) as {
            naturalWidth?: number
            naturalHeight?: number
            width?: number
            height?: number
        } | null

        return image ? {
            width: image.naturalWidth ?? image.width ?? 0,
            height: image.naturalHeight ?? image.height ?? 0,
        } : null
    }

    hasPendingImages(): boolean {
        return this.pending.size > 0
    }

    async waitForPendingImages(): Promise<void> {
        while (this.pending.size > 0 && !this.isDisposed) {
            await Promise.race([Promise.all(this.pending), this.disposed])
        }
    }

    onImageLoad(listener: () => void): () => void {
        if (this.isDisposed) {
            return noop
        }

        this.listeners.add(listener)
        this.removeCacheListener ??= this.cache.onImageLoad(() => {
            for (const current of this.listeners) {
                current()
            }
        })

        return () => {
            this.listeners.delete(listener)

            if (this.listeners.size === 0) {
                this.removeCacheListener?.()
                this.removeCacheListener = null
            }
        }
    }

    onImageSettled(listener: () => void): () => void {
        if (this.isDisposed) {
            return noop
        }

        this.settledListeners.add(listener)
        this.removeSettledCacheListener ??= this.cache.onImageSettled(() => {
            for (const current of this.settledListeners) {
                current()
            }
        })

        return () => {
            this.settledListeners.delete(listener)

            if (this.settledListeners.size === 0) {
                this.removeSettledCacheListener?.()
                this.removeSettledCacheListener = null
            }
        }
    }

    onDispose(listener: () => void): () => void {
        if (this.isDisposed) {
            listener()

            return noop
        }

        this.disposeListeners.add(listener)

        return () => this.disposeListeners.delete(listener)
    }

    dispose(): void {
        if (this.isDisposed) {
            return
        }

        this.isDisposed = true
        this.resolveDisposed()
        for (const listener of this.disposeListeners) {
            listener()
        }

        this.disposeListeners.clear()
        this.listeners.clear()
        this.settledListeners.clear()
        this.pending.clear()
        this.removeCacheListener?.()
        this.removeCacheListener = null
        this.removeSettledCacheListener?.()
        this.removeSettledCacheListener = null
    }

    private track(promise: Promise<void>): void {
        this.pending.add(promise)
        void promise.finally(() => this.pending.delete(promise))
    }
}