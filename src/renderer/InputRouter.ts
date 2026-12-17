import { guard } from '@/helpers/Errors'
import KeyboardFocus from '@/renderer/KeyboardFocus'
import Pointer from '@/renderer/Pointer'
import type Scene from '@/renderer/Scene'
import { Keys } from '@/static/Enums'
import type { Bounds } from '@/types/interfaces/RenderItemBase'
import type Point from '@/types/Point'
import type RenderItem from '@/types/RenderItem'

interface InputCallbacks {
    openChartMenu: () => boolean
    onChange: () => void
    onError: (error: unknown) => void
}

type KeyHandler = (event: KeyboardEvent) => boolean

export default class InputRouter {
    readonly pointer: Pointer

    private readonly keyHandlers: KeyHandler[] = []

    private readonly keyboard: KeyboardFocus

    get position(): Point | null {
        return this.keyboard.point ?? this.pointer.position
    }

    get focusBounds(): Bounds | null {
        return this.keyboard.target?.focusBounds ?? null
    }

    constructor(
        canvas: HTMLCanvasElement,
        private readonly scene: Scene,
        private readonly callbacks: InputCallbacks,
    ) {
        const { queue, layout, panels } = scene

        this.keyboard = new KeyboardFocus(queue, () => {
            callbacks.onChange()
        })

        this.pointer = new Pointer(canvas, () => layout.window, {
            onClick: (point: Point) => {
                guard(() => {
                    this.onClick(point)
                }, callbacks.onError)
            },
            onChange: () => {
                callbacks.onChange()
            },
            onKeyDown: (event: KeyboardEvent) => this.onKeyDown(event),
            onPointerMove: () => {
                this.keyboard.clear()
            },
            onBlur: () => {
                if (!this.pointer.context) {
                    this.keyboard.clear()
                }
            },
            canDrag: (point: Point) => !this.pointer.context && !this.getClickableItemAt(point),
            hasContextMenuAt: (point: Point) => !!scene.settings.contextMenu?.length
                                                && queue.items.some(item => item.hasContextMenuAt(point)),
            scrollBy: (point: Point, delta: number) => panels.scrollBy(point, delta),
            getScrollDrag: (point: Point) => panels.getScrollDrag(point),
        })

        this.addKeyHandler(event => this.keyboard.onKeyDown(event))
        this.addKeyHandler(event => this.onMenuKey(event))
    }

    addKeyHandler(handler: KeyHandler): void {
        this.keyHandlers.push(handler)
    }

    private getClickableItemAt(point: Point): RenderItem | undefined {
        const isContextOpen = (this.pointer.context !== null)

        return this.scene.queue.findTop(item => item.isClickableAt(point, isContextOpen))
    }

    private onKeyDown(event: KeyboardEvent) {
        let isHandled = false

        guard(() => isHandled = this.keyHandlers.some(handler => handler(event)), this.callbacks.onError)

        return isHandled
    }

    private onMenuKey(event: KeyboardEvent) {
        if (event.key === (Keys.Enter as string) && !this.keyboard.target) {
            return this.callbacks.openChartMenu()
        }

        const point = this.keyboard.point

        return !!point && InputRouter.isContextMenuKey(event) && this.pointer.openContextMenuAt(point)
    }

    private static isContextMenuKey(event: KeyboardEvent) {
        return event.key === (Keys.ContextMenu as string) || event.shiftKey && event.key === (Keys.F10 as string)
    }

    private onClick(point: Point) {
        this.getClickableItemAt(point)?.onClick?.()

        this.callbacks.onChange()
    }
}