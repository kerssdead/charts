import { ErrorType } from '@/static/Enums'

import { isNoiseMessage } from '../fuzz/failures'

describe('Fuzz failure filtering', () => {
    it('Should ignore the bare gauge range error', () => {
        expect(isNoiseMessage(ErrorType.InvalidGaugeRange))
            .toBe(true)
    })

    it('Should ignore the gauge range error inside the logged console message', () => {
        const message = `error: OCharts failed: ${ ErrorType.InvalidGaugeRange } Error JSHandle@object`

        expect(isNoiseMessage(message))
            .toBe(true)
    })

    it('Should report a real error inside the logged console message', () => {
        const message = 'error: OCharts failed: Invalid array length Error JSHandle@object'

        expect(isNoiseMessage(message))
            .toBe(false)
    })

    it('Should not classify an opaque logged console message as noise', () => {
        expect(isNoiseMessage('OCharts failed: Error JSHandle@object'))
            .toBe(false)
    })
})