import { COORDS_MAX_X, COORDS_MAX_Y } from '@/static/constants/Index'
import type Point from '@/types/Point'

export default class Units {
    constructor(private readonly pixel: Point, private readonly origin: Point = { x: 0, y: 0 }) {
    }

    static fromSize(width: number, height: number): Units {
        return new Units({ x: COORDS_MAX_X / width, y: COORDS_MAX_Y / height })
    }

    x(px: number): number {
        return px * this.pixel.x
    }

    y(px: number): number {
        return px * this.pixel.y
    }

    positionX(px: number): number {
        return (px - this.origin.x) * this.pixel.x
    }

    positionY(px: number): number {
        return (px - this.origin.y) * this.pixel.y
    }

    toPxX(value: number): number {
        return value / this.pixel.x
    }

    toPxY(value: number): number {
        return value / this.pixel.y
    }
}