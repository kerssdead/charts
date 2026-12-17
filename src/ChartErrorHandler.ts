import type ChartSettings from '@/types/ChartSettings'
import type ChartFailure from '@/ui/ChartFailure'

export interface ChartErrorHandlerOptions {
    isInactive: () => boolean
    stop: () => void
    failure: ChartFailure
    getDetails: () => object
    getOnError: () => ChartSettings['onError']
}

export default class ChartErrorHandler {
    private readonly options: ChartErrorHandlerOptions

    constructor(options: ChartErrorHandlerOptions) {
        this.options = options
    }

    guard(action: () => void): void {
        if (this.options.isInactive()) {
            return
        }

        try {
            action()
        } catch (error) {
            this.handle(error)
        }
    }

    handle(error: unknown): void {
        if (this.options.isInactive()) {
            return
        }

        try {
            this.options.stop()
        } catch (stopError) {
            console.error(stopError)
        }

        this.options.failure.report(error, this.options.getDetails(), this.options.getOnError())
    }
}