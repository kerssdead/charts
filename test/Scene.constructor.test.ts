import Queue from '@/render/Queue'
import ChartPanels from '@/renderer/ChartPanels'
import Scene from '@/renderer/Scene'
import { LIGHT_THEME } from '@/Theme'

import RecordingBackend from './RecordingBackend'

jest.mock('@/renderer/ChartPanels')

describe('Creating scene', () => {
    it('Should keep the given queue and theme', () => {
        const queue = new Queue()
        const backend = new RecordingBackend()
        const theme = { getPalette: () => LIGHT_THEME, sync: () => false }
        const scene = new Scene(queue, backend, theme)

        expect([scene.queue, scene.backend, scene.theme])
            .toEqual([queue, backend, theme])
    })

    it('Should build panels on the scene queue and layout', () => {
        const queue = new Queue()
        const scene = new Scene(
            queue,
            new RecordingBackend(),
            { getPalette: () => LIGHT_THEME, sync: () => false },
        )

        expect(ChartPanels)
            .toHaveBeenLastCalledWith(queue, scene.layout)
    })

    it('Should start without legend', () => {
        const scene = new Scene(new Queue(), new RecordingBackend(), {
            getPalette: () => LIGHT_THEME,
            sync: () => false,
        })

        expect(scene.legend)
            .toBeUndefined()
    })
})