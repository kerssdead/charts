import type ChartOptions from '@/types/ChartOptions'

export function bindMenuActions(settings: ChartOptions, element: HTMLElement): void {
    if (!settings.contextMenu) {
        return
    }

    settings.contextMenu = settings.contextMenu.map(item => {
        const id = item.id

        if (id === undefined || item.action) {
            return item
        }

        return {
            ...item,
            action: data => {
                element.dispatchEvent(new CustomEvent(id, { detail: data }))
            },
        }
    })
}