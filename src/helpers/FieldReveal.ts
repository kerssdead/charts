import { clamp } from '@/helpers/Geometry'

const FEATHER = .3

const ALPHA_BYTE = 3

const BYTES_PER_COLOR = 4

export default class FieldReveal {
    private arrivals = new Float32Array(0)

    private revealed: Uint32Array | null = null

    private revealedBytes: Uint8ClampedArray | null = null

    measure(levels: Uint8Array, levelCount: number): void {
        const counts = new Float32Array(levelCount)

        for (const level of levels) {
            counts[level]++
        }

        this.arrivals = new Float32Array(levelCount)

        let higher = 0

        for (let level = levelCount - 1; level >= 0; level--) {
            this.arrivals[level] = higher / levels.length
            higher += counts[level]
        }
    }

    getLut(lut: Uint32Array, progress: number): Uint32Array {
        if (progress >= 1) {
            return lut
        }

        const result = this.revealed ??= new Uint32Array(lut.length)
        const bytes = this.revealedBytes ??= new Uint8ClampedArray(result.buffer)

        result.set(lut)

        const revealProgress = progress * (1 + FEATHER)

        for (let level = 0; level < lut.length; level++) {
            const visible = clamp((revealProgress - this.arrivals[level]) / FEATHER, 0, 1)

            bytes[level * BYTES_PER_COLOR + ALPHA_BYTE] *= visible
        }

        return result
    }
}