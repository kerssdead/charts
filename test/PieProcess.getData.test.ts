import { LIGHT_THEME } from '@/Theme'

import PieProcess from '@/render/pie/PieProcess'
import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import RenderItemArc from '@/types/RenderItemArc'
import RenderItemText from '@/types/RenderItemText'
import RenderItemLeaderLine from '@/types/RenderItemLeaderLine'
import PieData from '@/types/data/PieData'
import Sector from '@/types/Sector'
import PieProcessSettings from '@/render/pie/PieProcessSettings'
import { createState } from './ViewStateTestData'
import { DARK_THEME } from './TestTheme'
import { ItemFlag as f } from '@/static/ItemFlag'
import CanvasWindow from '@/types/CanvasWindow'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string | undefined, font: number = 14) => (text?.length ?? 0) * font / 2
}))

const PIXEL = { x: 5000 / 800, y: 5000 / 600 }

const SMALL_PIXEL = { x: 5000 / 200, y: 5000 / 200 }

const SETTINGS: PieProcessSettings = { valuePostfix: undefined, theme: LIGHT_THEME, enableOther: false }

const sector = (label: string, value: number, extra: Partial<Sector> = {}) => {
    return new Sector({ id: label, label, value, color: '#ff0000', ...extra })
}

function create(data: Partial<PieData>, settings: Partial<PieProcessSettings> = {}, pixel = PIXEL) {
    const pieData = { values: [], ...data } as PieData

    return new PieProcess(pieData, pixel, { ...SETTINGS, ...settings }, { state: createState(pieData) })
}

function getItems(process: PieProcess) {
    return new Map(QueueItemsBuilder.build(process.getData()).map(item => [item.key ?? '', item]))
}

const getArc = (items: ReturnType<typeof getItems>, key: string) => items.get(key)?.shape as RenderItemArc

const getLeader = (items: ReturnType<typeof getItems>, key: string) => {
    return items.get(key)?.shape as RenderItemLeaderLine
}

const getText = (items: ReturnType<typeof getItems>, key: string) => items.get(key)?.shape as RenderItemText

describe('Getting pie data', () => {
    it('Should draw sectors proportionally to values', () => {
        const items = getItems(create({ values: [sector('A', 1), sector('B', 3)] }))

        expect([getArc(items, 'sector-A').startAngle, getArc(items, 'sector-A').endAngle])
            .toEqual([-Math.PI / 2, 0])
        expect([getArc(items, 'sector-B').startAngle, getArc(items, 'sector-B').endAngle])
            .toEqual([0, Math.PI * 3 / 2])
    })

    it('Should show label and tooltip text', () => {
        const items = getItems(create({ values: [sector('A', 1), sector('B', 3)] }))

        expect(getText(items, 'sector-label-A').value)
            .toBe('A')
        expect(items.get('sector-A')?.tooltipTemplate)
            .toBe('A\n1.00 (25%)')
    })

    it('Should add percent to label in label percent mode', () => {
        const items = getItems(create({ values: [sector('A', 1), sector('B', 3)], labelPercent: true }))

        expect(getText(items, 'sector-label-A').value)
            .toBe('A 25%')
    })

    it('Should add value and percent to pinned sector label', () => {
        const items = getItems(create({ values: [sector('A', 1, { pinned: true }), sector('B', 3)] }))

        expect(getText(items, 'sector-label-A').value)
            .toBe('A: 1.00 (25%)')
        expect(getArc(items, 'sector-A').pull)
            .toBeGreaterThan(0)
    })

    it('Should skip label of zero sector and ghost disabled sector', () => {
        const values = [sector('A', 1), sector('B', 0), sector('C', 2, { disabled: true })]

        const items = getItems(create({ values }))

        expect(items.has('sector-label-B'))
            .toBe(false)
        expect(items.get('sector-C')?.is(f.Ghost))
            .toBe(true)
        expect(items.get('sector-label-C')?.is(f.Ghost))
            .toBe(true)
    })

    it('Should connect each sector to its label with a leader line', () => {
        const items = getItems(create({ values: [sector('A', 1), sector('B', 3)] }))
        const leader = getLeader(items, 'sector-leader-A')

        expect(leader.origin)
            .toBe(getArc(items, 'sector-A'))
        expect(leader.target)
            .toBe(getText(items, 'sector-label-A'))
        expect(items.get('sector-leader-A')?.is(f.Fading))
            .toBe(false)
    })

    it('Should keep a leader line without target when the label is hidden', () => {
        const items = getItems(create({ values: [sector('A', 1), sector('B', 0)] }))

        expect(getLeader(items, 'sector-leader-B').target)
            .toBeNull()
    })

    it('Should ghost leader line of disabled sector', () => {
        const items = getItems(create({ values: [sector('A', 1), sector('B', 2, { disabled: true })] }))

        expect(items.get('sector-leader-B')?.is(f.Ghost))
            .toBe(true)
        expect(items.get('sector-leader-A')?.is(f.Ghost))
            .toBe(false)
    })

    it('Should draw leader line after its sector and before its label', () => {
        const keys = QueueItemsBuilder.build(create({ values: [sector('A', 1)] }).getData()).map(item => item.key)

        expect(keys.filter(key => key?.endsWith('-A')))
            .toEqual(['sector-A', 'sector-leader-A', 'sector-label-A'])
    })

    it('Should toggle pin on click and notify about change', () => {
        const values = [sector('A', 1), sector('B', 3)]
        const state = createState({ values })
        const onChange = jest.fn()
        const process = new PieProcess({ values } as PieData, PIXEL, SETTINGS, { state, onChange })
        getItems(process).get('sector-A')?.onClick?.()

        expect([state.pinned.has(values[0]), values[0].pinned])
            .toEqual([true, undefined])
        expect(onChange)
            .toHaveBeenCalledTimes(1)
    })

    it('Should group small sectors into other when enabled', () => {
        const values = [sector('A', 100), sector('B', .5), sector('C', .5)]

        const items = getItems(create({ values }, { enableOther: true }))

        expect([...items.keys()].filter(key => key.startsWith('sector-') && !key.includes('label') && !key.includes('leader')))
            .toEqual(['sector-A', 'sector-other'])
        expect(items.get('sector-other')?.tooltipTemplate)
            .toBe('Other\n1.00 (1%)\nB: 0.50 (0.5%)\nC: 0.50 (0.5%)')
        expect(items.get('sector-other')?.onClick)
            .toBeUndefined()
    })

    it('Should use the theme colour for grouped sectors', () => {
        const values = [sector('A', 100), sector('B', .5), sector('C', .5)]

        const items = getItems(create({ values }, { enableOther: true, theme: DARK_THEME }))

        expect(items.get('sector-other')?.color)
            .toBe(DARK_THEME.other)
    })

    it('Should not group small sectors when disabled', () => {
        const items = getItems(create({ values: [sector('A', 100), sector('B', .5), sector('C', .5)] }))

        expect(items.has('sector-other'))
            .toBe(false)
        expect(items.has('sector-C'))
            .toBe(true)
    })

    it('Should hide labels on small canvas', () => {
        const items = getItems(create({ values: [sector('A', 1), sector('B', 3)] }, {}, SMALL_PIXEL))

        expect(items.has('sector-label-A'))
            .toBe(false)
        expect(items.has('sector-A'))
            .toBe(true)
    })

    it('Should show inner title only when it fits inner radius', () => {
        const values = [sector('A', 1)]

        expect(getText(getItems(create({ values, innerRadius: 60, innerTitle: 'Total' })), 'inner-title').value)
            .toBe('Total')
        expect(getItems(create({ values, innerRadius: 0, innerTitle: 'Total' })).has('inner-title'))
            .toBe(false)
        expect(getItems(create({ values, innerRadius: 60 })).has('inner-title'))
            .toBe(false)
    })

    it('Should keep dense pie leader lines at least one pixel apart', () => {
        const getMinimumDistance = (pinnedId?: string) => {
            const width = 512
            const height = 200
            const count = 10
            const values = [
                sector('server-exception', 22, { pinned: pinnedId === 'server-exception' }),
                sector('request-failed', 16),
                sector('http-500', 11.5),
                sector('page-error', 8),
                sector('slow-request', 3),
                sector('ram-growth', 2),
                sector('rendered-nonvalue', 20),
                ...Array.from({ length: count }, (_, index) => sector(`small-sector-${index}`, 1.75))
            ]
            const process = create({ values, startAngle: 36 }, {}, { x: 5000 / width, y: 5000 / height })
            const items = new Map(QueueItemsBuilder.build(process.getData(), true).map(item => [item.key ?? '', item]))
            const window = new CanvasWindow(width, height)
            const paths: { id: string, points: { x: number, y: number }[] }[] = []

            for (const value of values) {
                const arc = items.get(`sector-${value.id}`)?.shape as RenderItemArc
                const label = items.get(`sector-label-${value.id}`)?.shape as RenderItemText
                const item = items.get(`sector-leader-${value.id}`)
                const leader = item?.shape as RenderItemLeaderLine

                if (!label || !item || !leader.targetItem)
                    continue

                arc.adjust(window)
                const arcShape = arc as unknown as { shape: (progress: number) => unknown }
                arcShape.shape(1)
                label.adjust(window)
                leader.adjust(window)

                const points: { x: number, y: number }[] = []
                const context = {
                    globalAlpha: 1,
                    beginPath: () => undefined,
                    moveTo: (x: number, y: number) => points.push({ x, y }),
                    bezierCurveTo: (x1: number, y1: number, x2: number, y2: number, x: number, y: number) => {
                        for (let step = 1; step <= 60; step++) {
                            const t = step / 60
                            const inverse = 1 - t
                            points.push({
                                x: inverse ** 3 * points[0].x + 3 * inverse ** 2 * t * x1 + 3 * inverse * t ** 2 * x2 + t ** 3 * x,
                                y: inverse ** 3 * points[0].y + 3 * inverse ** 2 * t * y1 + 3 * inverse * t ** 2 * y2 + t ** 3 * y
                            })
                        }
                    },
                    stroke: () => undefined
                }
                leader.render(context as unknown as CanvasRenderingContext2D, item)
                paths.push({ id: value.id, points })
            }

            let minimumDistance = Infinity

            for (let i = 0; i < paths.length; i++)
                for (let j = i + 1; j < paths.length; j++)
                    for (const pointA of paths[i].points)
                        for (const pointB of paths[j].points) {
                            const distance = Math.hypot(pointA.x - pointB.x, pointA.y - pointB.y)

                            if (distance < minimumDistance)
                                minimumDistance = distance
                        }

            return minimumDistance
        }

        const overlappingLeaderLines = [undefined, 'server-exception']
            .map(pinnedId => ({ pinnedId, distance: getMinimumDistance(pinnedId) }))
            .filter(({ distance }) => distance < 1)

        expect(overlappingLeaderLines)
            .toEqual([])
    })

    it('Should show zero percent in tooltip when all values are zero', () => {
        const items = getItems(create({ values: [sector('A', 0)] }))

        expect(items.get('sector-A')?.tooltipTemplate)
            .toBe('A\n0.00 (0%)')
    })
})