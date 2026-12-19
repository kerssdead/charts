export type { CanvasFactory } from '@/helpers/CanvasFactory'
export { createCanvas, getCanvasFactory, getContext } from '@/helpers/CanvasFactory'

export function isCanvasLike(value: unknown): value is HTMLCanvasElement {
    return (value !== null && value !== undefined) && typeof value === 'object' && typeof (value as HTMLCanvasElement).getContext === 'function'
}

export function isPixelBusy(pixel: number, canvasBackgroundInt: number): boolean {
    return pixel !== canvasBackgroundInt
}