import Value from '@/types/base/Value'

class Sector extends Value {
    pinned?: boolean

    protected isBlankValue(): boolean {
        return this.value === 0
    }

    canToggle(): boolean {
        return !this.isBlank
    }
}

export default Sector