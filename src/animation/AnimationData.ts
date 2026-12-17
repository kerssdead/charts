import ease from '@/animation/Animations'
import { clamp } from '@/helpers/Geometry'
import { MorphFade } from '@/static/Enums'

function getProgress(now: DOMHighResTimeStamp, start: DOMHighResTimeStamp, delay: number, duration: number) {
    return clamp((now - start - delay) / duration, 0, 1)
}

export default class AnimationData {
    alpha = 1

    grayscale = 0

    init = 1

    initDuration = 0

    initDelay = 0

    initStart: DOMHighResTimeStamp | null = null

    isLeaving = false

    morph = 1

    morphDuration = 0

    morphStart: DOMHighResTimeStamp | null = null

    morphDelay = 0

    appearDelay = 0

    appearDuration = 0

    morphFade: MorphFade | null = null

    removeAfterMorph = false

    initFade = false

    visibility = 1

    get isInitializing(): boolean {
        return this.initDuration > 0
    }

    get isMorphing(): boolean {
        return this.morphDuration > 0
    }

    startInit(duration: number, isLeaving: boolean): void {
        if (!isLeaving) {
            this.init = 0
            this.visibility = 0
        }

        this.isLeaving = isLeaving
        this.initFade = true
        this.initDuration = duration
        this.initDelay = isLeaving ? 0 : this.appearDelay
        this.initStart = null
    }

    startMorph(fade: MorphFade | null, duration: number, delay = 0): void {
        this.morphFade = fade
        this.morph = 0
        this.morphDuration = duration
        this.morphDelay = delay
        this.morphStart = null

        if (fade === MorphFade.In) {
            this.visibility = 0
        }
    }

    stepInit(now: DOMHighResTimeStamp): boolean {
        if (!this.isInitializing) {
            return false
        }

        this.initStart ??= now

        const progress = getProgress(now, this.initStart, this.initDelay, this.initDuration)
        const transition = ease(progress)

        this.init = this.isLeaving ? 1 - transition : transition

        if (progress < 1) {
            return false
        }

        this.init = this.isLeaving ? 0 : 1
        this.initDuration = 0
        this.initFade = this.isLeaving

        return this.isLeaving
    }

    stepMorph(now: DOMHighResTimeStamp): boolean {
        if (!this.isMorphing) {
            return false
        }

        this.morphStart ??= now

        const progress = getProgress(now, this.morphStart, this.morphDelay, this.morphDuration)

        this.morph = ease(progress)

        if (progress < 1) {
            return false
        }

        this.morph = 1
        this.morphDuration = 0

        if (!this.removeAfterMorph) {
            this.morphFade = null
        }

        return this.removeAfterMorph
    }

    updateVisibility(isFading: boolean): void {
        if (!isFading) {
            this.visibility = 1
        } else if (this.initFade) {
            this.visibility = this.init
        } else if (this.morphFade === MorphFade.In) {
            this.visibility = this.morph
        } else if (this.morphFade === MorphFade.Out) {
            this.visibility = 1 - this.morph
        } else {
            this.visibility = 1
        }
    }
}