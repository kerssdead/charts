import { onReducedMotionChange } from '@/helpers/Motion'
import { FontEvents } from '@/static/Enums'

export default class ChartEnvironment {
    private removeListeners: (() => void) | null = null

    constructor(
        private readonly element: HTMLElement | null,
        private readonly onFontsLoaded: () => void,
        private readonly onMotionPreferenceChange: () => void,
    ) {
    }

    bind(): void {
        if (this.removeListeners || !this.element || typeof document === 'undefined') {
            return
        }

        const fonts = document.fonts as FontFaceSet | undefined
        const stopListeningToMotionPreference = onReducedMotionChange(this.onMotionPreferenceChange)

        fonts?.addEventListener(FontEvents.LoadingDone, this.onFontsLoaded)

        this.removeListeners = () => {
            fonts?.removeEventListener(FontEvents.LoadingDone, this.onFontsLoaded)
            stopListeningToMotionPreference()
        }
    }

    unbind(): void {
        this.removeListeners?.()
        this.removeListeners = null
    }
}