import QueueItemsBuilder from '@/builders/QueueItemsBuilder'
import { withAlpha } from '@/helpers/Color'
import { getRenderItemRectangle, getRenderItemText } from '@/helpers/RenderItemShapes'
import { stringWidth } from '@/helpers/Text'
import { TRACK_ALPHA } from '@/render/segmentedBar/SegmentedBarConstants'
import SegmentedBarProcess from '@/render/segmentedBar/SegmentedBarProcess'
import { COORDS_MAX_X, COORDS_MAX_Y } from '@/static/constants/Index'
import { LIGHT_THEME } from '@/Theme'
import type SegmentedBarData from '@/types/data/SegmentedBarData'
import type ProcessSettings from '@/types/ProcessSettings'
import type RenderItemText from '@/types/RenderItemText'
import Sector from '@/types/Sector'
import SegmentedBarStop from '@/types/SegmentedBarStop'

import { DARK_THEME } from './TestTheme'
import { createState } from './ViewStateTestData'

jest.mock('@/helpers/Text', () => ({
    ...jest.requireActual('@/helpers/Text'),
    stringWidth: (text: string) => text.length * 10,
}))

const PIXEL = { x: 5000 / 1000, y: 5000 / 40 }

const SETTINGS: ProcessSettings = { valuePostfix: undefined, theme: LIGHT_THEME }

const BAR = { x: 7 * PIXEL.x, width: COORDS_MAX_X - 14 * PIXEL.x }

function getItems(data: Partial<SegmentedBarData>, settings = SETTINGS, pixel = PIXEL) {
    const process = new SegmentedBarProcess(
        { values: [], stops: [], ...data },
        pixel,
        settings,
        { state: createState() },
    )

    return new Map(QueueItemsBuilder.build(process.getData()).map(item => [item.key ?? '', item]))
}

function getRects(data: Partial<SegmentedBarData>) {
    return new Map([...getItems(data)].map(([key, item]) => [key, getRenderItemRectangle(item.shape)]))
}

const part = (id: string, value: number) => new Sector({ id, value, color: '#ff0000' })

const stop = (id: string, value: number | string) => new SegmentedBarStop({ id, value, color: '#0000ff' })

describe('Getting segmented bar data', () => {
    it('Should lay out parts proportionally and skip zero parts', () => {
        const rects = getRects({ values: [part('a', 1), part('b', 0), part('c', 3)] })

        expect(rects.has('segmented-bar-part-b')).toBe(false)
        expect(rects.get('segmented-bar-part-a')?.absolute.width).toBeCloseTo(BAR.width / 4)
        expect(rects.get('segmented-bar-part-c')?.absolute.x).toBeCloseTo(BAR.x + BAR.width / 4)
    })

    it('Should apply minimal part width', () => {
        const rects = getRects({ values: [part('a', 1), part('b', 10000)] })

        expect(rects.get('segmented-bar-part-a')?.absolute.width).toBeCloseTo(4 * PIXEL.x)
    })

    it('Should place stops by value, by percent and clamp them', () => {
        const rects = getRects({
            values: [part('a', 1), part('b', 3)],
            stops: [stop('value', 1), stop('percent', ' 50% '), stop('outside', 100)],
        })

        expect(rects.get('segmented-bar-stop-value')?.absolute.x).toBeCloseTo(BAR.x + BAR.width / 4)
        expect(rects.get('segmented-bar-stop-percent')?.absolute.x).toBeCloseTo(BAR.x + BAR.width / 2)
        expect(rects.get('segmented-bar-stop-outside')?.absolute.x).toBeCloseTo(BAR.x + BAR.width - 5 * PIXEL.x)
    })

    it('Should keep stop outline inside the bar', () => {
        const rects = getRects({ values: [part('a', 1)], stops: [stop('start', 0), stop('end', 1)] })

        expect(rects.get('segmented-bar-stop-start')?.absolute.x).toBeCloseTo(BAR.x + 5 * PIXEL.x)
        expect(rects.get('segmented-bar-stop-end')?.absolute.x).toBeCloseTo(BAR.x + BAR.width - 5 * PIXEL.x)
    })

    it('Should hide label of part narrower than its padding', () => {
        const items = getItems({
            values: [
                new Sector({ id: 'narrow', label: 'Lorem', value: 1, color: '#ff0000' }),
                new Sector({ id: 'wide', label: 'Ipsum', value: 10000, color: '#ff0000' }),
            ],
        })

        expect(items.has('segmented-bar-part-narrow-label')).toBe(false)
        expect(items.has('segmented-bar-part-wide-label')).toBe(true)
    })

    it('Should keep a long side label inside the canvas right edge', () => {
        const label = 'Supercalifragilisticexpialidocious0'
        const items = getItems({
            leftLabel: label,
        }, SETTINGS, { x: COORDS_MAX_X / 200, y: COORDS_MAX_Y / 600 })
        const text = items.get('segmented-bar-left-label')?.shape as RenderItemText
        const right = text.absolute.x / (COORDS_MAX_X / 200) + stringWidth(text.value, text.fontSize)

        expect(right).toBeLessThanOrEqual(200)
    })

    it('Should prevent long labels from overlapping neighboring segments in a narrow panel', () => {
        const dominantValues: Record<number, number> = {
            4: 380587107967.5853,
            7: 791803561151.0277,
            20: 286854919046.1636,
            35: 799580728169.5306,
        }
        const values = Array.from({ length: 60 }, (_, index) => {
            return new Sector({
                id: String(index),
                label: `Supercalifragilisticexpialidocious${ String(index) }`,
                value: dominantValues[index] ?? 0.000001,
                color: '#ff0000',
            })
        })
        const items = getItems({ values }, SETTINGS, { x: COORDS_MAX_X / 66, y: COORDS_MAX_Y / 300 })
        const labels = [...items.entries()]
            .filter(([key]) => key.endsWith('-label'))
            .map(([, item]) => getRenderItemText(item.shape))
            .sort((a, b) => a.absolute.x - b.absolute.x)
        const overlaps = labels.flatMap((first, index) => labels.slice(index + 1).map(second => {
            const firstLeft = first.absolute.x / (COORDS_MAX_X / 66)
            const secondLeft = second.absolute.x / (COORDS_MAX_X / 66)

            return firstLeft + stringWidth(first.value, first.fontSize) - secondLeft
        }))

        expect(overlaps.some(overlap => overlap > 3))
            .toBe(false)
    })

    it('Should pick label color with higher contrast on part color', () => {
        const items = getItems({
            values: [
                new Sector({ id: 'mid', label: 'Lorem', value: 1, color: '#959595' }),
                new Sector({ id: 'dark', label: 'Ipsum', value: 1, color: '#0000ff' }),
            ],
        })

        expect(items.get('segmented-bar-part-mid-label')?.color).toBe('#000000')
        expect(items.get('segmented-bar-part-dark-label')?.color).toBe('#ffffff')
    })

    it('Should scale parts to 100% in percentage mode and show empty track', () => {
        const rects = getRects({ percentageMode: true, values: [part('a', 20), part('b', 30)], stops: [stop('value', 60)] })

        expect(rects.get('segmented-bar-part-a')?.absolute.width).toBeCloseTo(BAR.width * .2)
        expect(rects.get('segmented-bar-part-b')?.absolute.x).toBeCloseTo(BAR.x + BAR.width * .2)
        expect(rects.get('segmented-bar-part-b')?.absolute.width).toBeCloseTo(BAR.width * .3)
        expect(rects.get('segmented-bar-track')?.absolute.width).toBeCloseTo(BAR.width)
        expect(rects.get('segmented-bar-stop-value')?.absolute.x).toBeCloseTo(BAR.x + BAR.width * .6)
    })

    it('Should cut parts over 100% at the bar end in percentage mode', () => {
        const rects = getRects({ percentageMode: true, values: [part('a', 70), part('b', 40), part('c', 10)] })

        expect(rects.get('segmented-bar-part-b')?.absolute.width).toBeCloseTo(BAR.width * .3)
        expect(rects.has('segmented-bar-part-c')).toBe(false)
        expect(rects.has('segmented-bar-track')).toBe(false)
    })

    it('Should use sum of parts without percentage mode', () => {
        const rects = getRects({ values: [part('a', 20), part('b', 60)] })

        expect(rects.get('segmented-bar-part-a')?.absolute.width).toBeCloseTo(BAR.width / 4)
        expect(rects.has('segmented-bar-track')).toBe(false)
    })

    it('Should show track and scale stops to the largest one when there are no parts', () => {
        const rects = getRects({ values: [part('a', 0)], stops: [stop('small', 1), stop('large', 4), stop('percent', '50%')] })

        expect(rects.get('segmented-bar-track')?.absolute.width).toBeCloseTo(BAR.width)
        expect(rects.get('segmented-bar-stop-small')?.absolute.x).toBeCloseTo(BAR.x + BAR.width / 4)
        expect(rects.get('segmented-bar-stop-large')?.absolute.x).toBeCloseTo(BAR.x + BAR.width - 5 * PIXEL.x)
        expect(rects.get('segmented-bar-stop-percent')?.absolute.x).toBeCloseTo(BAR.x + BAR.width / 2)
    })

    it('Should label wide parts on both sides', () => {
        const items = getItems({
            values: [
                new Sector({ id: 'left', label: 'Left', value: 10000, color: '#ff0000' }),
                new Sector({ id: 'right', label: 'Right', value: 10000, color: '#ff0000' }),
            ],
        })

        expect(items.has('segmented-bar-part-left-label'))
            .toBe(true)
        expect(items.has('segmented-bar-part-right-label'))
            .toBe(true)
    })

    it('Should add left and right labels from the data', () => {
        const items = getItems({
            values: [part('a', 1), part('b', 1)],
            leftLabel: 'Left label',
            rightLabel: 'Right label',
        })

        expect(items.has('segmented-bar-left-label'))
            .toBe(true)
        expect(items.has('segmented-bar-right-label'))
            .toBe(true)
    })

    it('Should use the theme colour for the track', () => {
        const items = getItems({ percentageMode: true }, { ...SETTINGS, theme: DARK_THEME })

        expect(items.get('segmented-bar-track')?.color)
            .toBe(withAlpha(DARK_THEME.text, TRACK_ALPHA))
    })

    it('Should show percent values in tooltips in percentage mode', () => {
        const items = getItems({
            percentageMode: true,
            values: [new Sector({ id: 'a', label: 'Lorem', value: 15, color: '#ff0000' })],
            stops: [new SegmentedBarStop({ id: 'b', label: 'Ipsum', value: 40, color: '#0000ff' })],
        })

        expect(items.get('segmented-bar-part-a')?.tooltipTemplate).toBe('Lorem\n15%')
        expect(items.get('segmented-bar-stop-b')?.tooltipTemplate).toBe('Ipsum\n40%')
    })

    it('Should show string data in tooltip and pass object data to item', () => {
        const items = getItems({
            values: [
                new Sector({ id: 'text', label: 'Lorem', value: 1, color: '#ff0000', data: 'Ipsum: 7<br/>Dolor: <b>9</b>' }),
                new Sector({ id: 'object', label: 'Amet', value: 1, color: '#ff0000', data: { Sit: '9' } }),
            ],
        })

        const text = items.get('segmented-bar-part-text')
        const object = items.get('segmented-bar-part-object')

        expect(text?.tooltipTemplate).toBe('Lorem\nIpsum: 7\nDolor: <b>9</b>\n1.00 (50%)')
        expect(text?.data).toBeNull()
        expect(object?.tooltipTemplate).toBe('Amet\n1.00 (50%)')
        expect(object?.data).toEqual({ Sit: '9' })
    })
})