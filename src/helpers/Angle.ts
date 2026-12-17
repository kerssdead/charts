const Angle = {
    toRadians(degrees: number): number {
        return degrees * Math.PI / 180
    },

    normalize(angle: number): number {
        return Math.atan2(Math.sin(angle), Math.cos(angle))
    },
}

export default Angle