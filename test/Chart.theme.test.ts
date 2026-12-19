import { rendererCalls } from './ChartRendererMock'
import { installChartEnvironment, removeChartEnvironment } from './ChartTestData'

jest.mock('@/renderer/Renderer', () => jest.requireActual('./ChartRendererMock').mockRendererModule)

afterEach(() => {
    removeChartEnvironment()
})

describe('Changing chart theme', () => {
    it('Should rebuild theme styles without normalizing settings again', () => {
        const { create, changeTheme, media } = installChartEnvironment()
        const motionPreference = { matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() }
        const matchMedia = (query: string) => query.includes('color-scheme') ? media : motionPreference

        Object.assign(globalThis, {
            matchMedia,
            window: { devicePixelRatio: 1, matchMedia },
        })
        const chart = create()

        rendererCalls.length = 0
        changeTheme(true)

        expect(rendererCalls)
            .toEqual(['themeChanged'])

        chart.destroy()
    })
})