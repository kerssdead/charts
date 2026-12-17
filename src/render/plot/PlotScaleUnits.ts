export function toScaleUnits(value: number, isLog: boolean): number {
    return isLog ? Math.log10(value) : value
}

export function fromScaleUnits(units: number, isLog: boolean): number {
    return isLog ? Math.pow(10, units) : units
}