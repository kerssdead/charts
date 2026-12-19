export default class ResizeRebuild {
    private timer: ReturnType<typeof setTimeout> | null = null

    private isPaused = false

    private hasPendingRebuild = false

    constructor(private readonly delay: number, private readonly rebuild: () => void) {
    }

    schedule(): void {
        this.hasPendingRebuild = true
        this.clearTimer()

        if (!this.isPaused) {
            this.timer = setTimeout(() => {
                this.timer = null

                this.hasPendingRebuild = false
                this.rebuild()
            }, this.delay)
        }
    }

    pause(): void {
        this.isPaused = true
        this.clearTimer()
    }

    resume(): void {
        this.isPaused = false

        if (this.hasPendingRebuild) {
            this.schedule()
        }
    }

    cancel(): void {
        this.hasPendingRebuild = false
        this.clearTimer()
    }

    private clearTimer(): void {
        if (this.timer !== null) {
            clearTimeout(this.timer)
            this.timer = null
        }
    }
}