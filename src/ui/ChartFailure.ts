import type ChartSettings from '@/types/ChartSettings'
import { createErrorMessage } from '@/ui/ErrorMessage'

export default class ChartFailure {
    isActive = false

    private message?: HTMLElement

    constructor(private readonly element: HTMLElement | null) {
    }

    report(error: unknown, details: object, onError?: ChartSettings['onError']): void {
        this.isActive = true

        const message = error instanceof Error ? error.message : String(error)

        console.error(`OCharts failed: ${ message }`, error, details)

        const isHandled = ChartFailure.isHandled(error, onError)

        const isActive: unknown = this.isActive

        if (isActive === false) {
            return
        }

        if (!isHandled && this.element && typeof document !== 'undefined') {
            this.message = createErrorMessage()
            this.element.appendChild(this.message)
        }
    }

    clear(): void {
        this.isActive = false

        this.message?.remove()
        this.message = undefined
    }

    private static isHandled(error: unknown, onError?: ChartSettings['onError']) {
        try {
            return onError?.(error) === true
        } catch (handlerError) {
            console.error(handlerError)

            return false
        }
    }
}