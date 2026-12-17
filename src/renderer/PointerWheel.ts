import { clamp } from '@/helpers/Geometry'
import { ZOOM_DEFAULT_STEP } from '@/static/constants/Index'
import type Point from '@/types/Point'

interface WheelHandlers {
    isZoomEnabled: () => boolean
    zoom: (step: number, point: Point) => boolean
    scrollBy: (point: Point, delta: number) => boolean | null
    onChange: () => void
}

const WHEEL_NOTCH = 100

const WHEEL_LINE_HEIGHT = 16

const WHEEL_LATCH = 400

export default class PointerWheel {
    private lastWheel: DOMHighResTimeStamp = -Infinity

    private zoomFrame: number | null = null

    private zoomDelta = 0

    private zoomPoint: Point | null = null

    private zoomTime: DOMHighResTimeStamp | null = null

    constructor(private readonly handlers: WheelHandlers) {
    }

    cancelZoom(): void {
        if ((this.zoomFrame !== null)) {
            cancelAnimationFrame(this.zoomFrame)
        }

        this.zoomFrame = null
        this.zoomDelta = 0
        this.zoomPoint = null
        this.zoomTime = null
    }

    handle(event: WheelEvent, point: Point): void {
        const delta = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? WHEEL_LINE_HEIGHT : 1)

        if (!event.ctrlKey && !event.metaKey && (delta === 0 || this.scroll(event, point, delta) !== null)) {
            return
        }

        if (!this.handlers.isZoomEnabled()) {
            return
        }

        event.preventDefault()

        const step = clamp(-delta / WHEEL_NOTCH, -1, 1) * ZOOM_DEFAULT_STEP

        if (step === 0) {
            return
        }

        this.zoomDelta += Math.log1p(step)
        this.zoomPoint = point

        this.zoomFrame ??= requestAnimationFrame(time => {
            this.animateZoom(time)
        })
    }

    private animateZoom(time: DOMHighResTimeStamp) {
        this.zoomFrame = null

        const elapsed = (this.zoomTime === null) ? 16.7 : Math.min(time - this.zoomTime, 50)
        const progress = 1 - Math.exp(-elapsed / 75)
        const delta = this.zoomDelta * progress

        this.zoomDelta -= delta
        this.zoomTime = time

        if (Math.abs(delta) > 0 && this.zoomPoint && this.handlers.zoom(Math.expm1(delta), this.zoomPoint)) {
            this.handlers.onChange()
        }

        if (Math.abs(this.zoomDelta) < .001) {
            this.zoomDelta = 0
            this.zoomPoint = null
            this.zoomTime = null

            return
        }

        this.zoomFrame = requestAnimationFrame(nextTime => {
            this.animateZoom(nextTime)
        })
    }

    private scroll(event: WheelEvent, point: Point, delta: number): boolean | null {
        const isScrolled = this.handlers.scrollBy(point, delta)
        const isLatched = event.timeStamp - this.lastWheel <= WHEEL_LATCH

        if ((isScrolled === null) || !isScrolled && !isLatched) {
            return isScrolled
        }

        event.preventDefault()

        this.lastWheel = event.timeStamp

        if (isScrolled) {
            this.handlers.onChange()
        }

        return isScrolled
    }
}