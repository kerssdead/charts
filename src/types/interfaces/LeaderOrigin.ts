export interface LeaderStart {
    x: number
    y: number
    angle: number
    distance: number
    lift: number
}

export default interface LeaderOrigin {
    leaderOrigin(progress?: number): LeaderStart
}