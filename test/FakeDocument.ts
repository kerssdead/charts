import noop from '@/helpers/Noop'
import { Events } from '@/static/Enums'

type Listener = (event?: unknown) => void

export class FakeElement {
    readonly tagName: string

    parent: FakeElement | undefined

    children: (FakeElement | string)[] = []

    textContent = ''

    innerHTML = ''

    href = ''

    download = ''

    title = ''

    id = ''

    hidden = false

    type = ''

    placeholder = ''

    value = ''

    onclick: (() => void) | undefined

    oncancel: (() => void) | null = null

    disabled = false

    focus() {
        noop()
    }

    showModal: (() => void) | undefined

    close: (() => void) | undefined

    offsetLeft = 0

    offsetWidth = 0

    scrollHeight = 0

    readonly classes = new Set<string>()

    readonly attributes = new Map<string, string>()

    readonly listeners = new Map<string, Listener[]>()

    readonly style: Record<string, string> & { setProperty(name: string, value: string): void }

    readonly classList = {
        add: (name: string) => this.classes.add(name),
        contains: (name: string) => this.classes.has(name),
    }

    constructor(tagName: string) {
        this.tagName = tagName

        const style: Record<string, string> = {}

        this.style = Object.assign(style, { setProperty: (name: string, value: string) => style[name] = value })
    }

    get elements() {
        return this.children.filter(child => child instanceof FakeElement)
    }

    get text(): string {
        return this.textContent + this.children.map(child => typeof child === 'string' ? child : child.text).join('')
    }

    get isConnected() {
        return this.parent !== undefined
    }

    remove() {
        this.parent?.children.splice(this.parent.children.indexOf(this), 1)
        this.parent = undefined
    }

    setAttribute(name: string, value: string) {
        this.attributes.set(name, value)
    }

    removeAttribute(name: string) {
        this.attributes.delete(name)
    }

    getAttribute(name: string) {
        return this.attributes.get(name) ?? null
    }

    append(...nodes: (FakeElement | string)[]) {
        for (const node of nodes) {
            if (node instanceof FakeElement) {
                node.parent?.children.splice(node.parent.children.indexOf(node), 1)
                node.parent = this
            }

            this.children.push(node)
        }
    }

    appendChild(node: FakeElement) {
        this.append(node)
    }

    addEventListener(type: string, listener: Listener) {
        this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener])
    }

    dispatch(type: string, event?: unknown) {
        for (const listener of this.listeners.get(type) ?? []) {
            listener(event)
        }
    }

    click() {
        this.dispatch(Events.Click)
        this.onclick?.()
    }

    contains(node: FakeElement | undefined) {
        return node === this || (node instanceof FakeElement && this.elements.includes(node))
    }

    findByClass(name: string): FakeElement[] {
        return this.elements.flatMap(child => [
            ...(child.classes.has(name) ? [child] : []),
            ...child.findByClass(name),
        ])
    }
}

export function installFakeDocument() {
    const body = new FakeElement('body')

    Object.assign(globalThis, {
        document: { body, createElement: (tagName: string) => new FakeElement(tagName) },
        getComputedStyle: () => ({ fontFamily: '' }),
    })

    return body
}