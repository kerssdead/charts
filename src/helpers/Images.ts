import { ImageCrossOrigin } from '@/static/Enums'

const IMAGE_RETRY_DELAY = 30000

export type ImageLoader = (src: string) => Promise<CanvasImageSource>

let imageLoader: ImageLoader | null = null

interface ImageEntry {
    image: CanvasImageSource | null
    failedAt: number | null
}

const images = new Map<string, ImageEntry>()

const pending = new Set<Promise<void>>()

const warnedKeys = new Set<string>()

const listeners = new Set<() => void>()

export function setImageLoader(loader: ImageLoader | null): void {
    imageLoader = loader
}

export function hasPendingImages(): boolean {
    return pending.size > 0
}

export async function waitForPendingImages(): Promise<void> {
    while (pending.size > 0) {
        await Promise.all(pending)
    }
}

export function onImageLoad(listener: () => void) {
    listeners.add(listener)

    return (): void => {
        listeners.delete(listener)
    }
}

export function getImage(url: string, crossOrigin = ImageCrossOrigin.Auto): CanvasImageSource | null {
    const key = `${ crossOrigin } ${ url }`
    const entry = images.get(key)

    if (entry && !canRetry(entry)) {
        return entry.image
    }

    if (imageLoader || typeof Image !== 'undefined') {
        load(key, url, crossOrigin)
    }

    return null
}

function canRetry(entry: ImageEntry) {
    return (entry.failedAt !== null) && Date.now() - entry.failedAt >= IMAGE_RETRY_DELAY
}

function load(key: string, url: string, crossOrigin: ImageCrossOrigin) {
    const entry: ImageEntry = { image: null, failedAt: null }

    images.set(key, entry)

    const onLoad = (image: CanvasImageSource) => {
        entry.image = image

        for (const listener of listeners) {
            listener()
        }
    }
    const onError = () => {
        entry.failedAt = Date.now()

        warnOnce(key, url, crossOrigin)
    }

    if (imageLoader) {
        const promise = imageLoader(url).then(onLoad, onError).finally(() => pending.delete(promise))

        pending.add(promise)

        return
    }

    const onCorsError = () => {
        request(url, ImageCrossOrigin.None, onLoad, onError)
    }

    if (crossOrigin === ImageCrossOrigin.Auto) {
        request(url, ImageCrossOrigin.Anonymous, onLoad, onCorsError)
    } else {
        request(url, crossOrigin, onLoad, onError)
    }
}

function request(
    url: string,
    crossOrigin: ImageCrossOrigin,
    onLoad: (image: CanvasImageSource) => void,
    onError: () => void,
) {
    const image = new Image()

    if (crossOrigin !== ImageCrossOrigin.None) {
        image.crossOrigin = crossOrigin
    }

    image.onload = () => {
        onLoad(image)
    }
    image.onerror = onError
    image.src = url
}

function warnOnce(key: string, url: string, crossOrigin: ImageCrossOrigin) {
    if (warnedKeys.has(key)) {
        return
    }

    warnedKeys.add(key)

    if (crossOrigin === ImageCrossOrigin.Auto || crossOrigin === ImageCrossOrigin.None) {
        console.warn('OCharts: image failed to load:', url)
    } else {
        console.warn(
            'OCharts: image failed to load:',
            url,
            '- it may lack CORS headers; ImageCrossOrigin.Auto falls back to loading without them',
        )
    }
}