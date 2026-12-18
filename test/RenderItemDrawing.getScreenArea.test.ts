import Rectangle from '@/helpers/Rectangle'
import CanvasWindow from '@/types/CanvasWindow'

describe('Getting screen area', () => {
    it('Should keep the dimensions of each screen independent', () => {
        const firstScreen = new CanvasWindow(100, 50)
        const secondScreen = new CanvasWindow(200, 150)
        const firstArea = Rectangle.screenArea(firstScreen)

        expect(Rectangle.screenArea(secondScreen))
            .toEqual({ x: 0, y: 0, width: 200, height: 150 })

        expect(firstArea)
            .toEqual({ x: 0, y: 0, width: 100, height: 50 })
    })
})