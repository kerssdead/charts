type TooltipResolver = () => string

export type Tooltip = string | TooltipResolver

export function resolveTooltip(tooltip: Tooltip | null) {
    return typeof tooltip === 'function' ? tooltip() : tooltip
}