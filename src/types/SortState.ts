export default class SortState {
    private currentColumn?: string

    private isCurrentDescending = false

    get column(): string | undefined {
        return this.currentColumn
    }

    get isDescending(): boolean {
        return this.isCurrentDescending
    }

    sortBy(column: string): void {
        this.isCurrentDescending = this.currentColumn === column && !this.isCurrentDescending
        this.currentColumn = column
    }

    update(column: string | undefined, isDescending: boolean | undefined = false): void {
        if (column === undefined) {
            return
        }

        this.currentColumn = column
        this.isCurrentDescending = isDescending
    }
}