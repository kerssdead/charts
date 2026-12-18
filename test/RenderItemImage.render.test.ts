import type { ImageResources } from '@/helpers/Images'
import { ImageCrossOrigin } from '@/static/Enums'

import { context, image, WINDOW } from './RenderItemImageTestData'

const getImage = jest.fn()

const resources = { getImage } as unknown as ImageResources

beforeEach(() => getImage.mockReset())

describe('Rendering image', () => {
    it('Should fill the circle when the image is not loaded', () => {
        getImage.mockReturnValue(null)

        const item = image()
        const ctx = context()

        item.adjust(WINDOW)
        item.render(ctx as unknown as CanvasRenderingContext2D, undefined, resources)

        expect(ctx.arc)
            .toHaveBeenCalledWith(200, 400, 50, 0, Math.PI * 2)
        expect(ctx.fill)
            .toHaveBeenCalledTimes(1)
        expect(ctx.drawImage)
            .not.toHaveBeenCalled()
    })

    it('Should clip and draw the loaded image', () => {
        getImage.mockReturnValue({ naturalWidth: 10, naturalHeight: 20 })

        const item = image()
        const ctx = context()

        item.adjust(WINDOW)
        item.render(ctx as unknown as CanvasRenderingContext2D, undefined, resources)

        expect(ctx.save)
            .toHaveBeenCalled()
        expect(ctx.clip)
            .toHaveBeenCalled()
        expect(ctx.drawImage)
            .toHaveBeenCalled()
        expect(ctx.restore)
            .toHaveBeenCalled()
    })

    it('Should draw a loaded image over the whole box', () => {
        const loadedImage = { naturalWidth: 10, naturalHeight: 20 }
        getImage.mockReturnValue(loadedImage)

        const item = image()
        const ctx = context()

        item.box = { x: 1000, y: 2000, width: 500, height: 250 }
        item.adjust(WINDOW)
        item.render(ctx as unknown as CanvasRenderingContext2D, undefined, resources)

        expect(ctx.drawImage)
            .toHaveBeenCalledWith(loadedImage, 200, 400, 100, 50)
        expect(ctx.clip)
            .not.toHaveBeenCalled()
    })

    it('Should draw nothing for a box while the image is not loaded', () => {
        getImage.mockReturnValue(null)

        const item = image()
        const ctx = context()

        item.box = { x: 1000, y: 2000, width: 500, height: 250 }
        item.adjust(WINDOW)
        item.render(ctx as unknown as CanvasRenderingContext2D, undefined, resources)

        expect(ctx.drawImage)
            .not.toHaveBeenCalled()
        expect(ctx.arc)
            .not.toHaveBeenCalled()
        expect(ctx.fill)
            .not.toHaveBeenCalled()
    })

    it('Should load images with the configured cross origin', () => {
        getImage.mockReturnValue(null)

        const item = image()

        item.crossOrigin = ImageCrossOrigin.Anonymous

        const ctx = { arc: jest.fn(), fill: jest.fn() }

        item.adjust(WINDOW)
        item.render(ctx as unknown as CanvasRenderingContext2D, undefined, resources)

        expect(getImage)
            .toHaveBeenCalledWith('chart.png', ImageCrossOrigin.Anonymous)
    })
})