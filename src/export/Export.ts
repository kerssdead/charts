import { getTableRows } from '@/charts/ChartDefinitions'
import { getTotals } from '@/export/TableTotals'
import { getContext, isPixelBusy } from '@/helpers/Canvas'
import { Tag } from '@/static/Enums'
import type { TextResources as Texts } from '@/static/TextResources'
import TextResources from '@/static/TextResources'
import type ChartItem from '@/types/ChartItem'
import type Size from '@/types/Size'

const PNG_MARGIN = 4

const REVOKE_DELAY = 1000

const CSV_FORMULA = /^[=+\-@\t\r]/

const toCsvText = (value: unknown): string => {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return String(value)
    }

    if (value instanceof Date) {
        return value.toISOString()
    }

    if (value === null || value === undefined || typeof value === 'symbol') {
        return ''
    }

    const serialized: unknown = JSON.stringify(value)

    return typeof serialized === 'string' ? serialized : ''
}

const escapeCsvValue = (value: unknown) => {
    const text = toCsvText(value)
    const escaped = typeof value === 'string' && CSV_FORMULA.test(text) && Number.isNaN(Number(text))
        ? '\'' + text
        : text

    return '"' + escaped.replace(/"/g, '""') + '"'
}

interface PngOptions {
    ratio: number
    title: string
    exclude?: DOMRect
    prepare?: () => void
    defaultName?: string
}

const copyCanvas = (canvas: HTMLCanvasElement, { ratio, exclude }: PngOptions) => {
    const source = document.createElement(Tag.Canvas)
    source.width = canvas.width
    source.height = canvas.height

    const ctx = getContext(source, true)

    ctx.drawImage(canvas, 0, 0)

    if (exclude) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
        ctx.clearRect(exclude.x, exclude.y, exclude.width, exclude.height)
    }

    return { source, ctx }
}

const isEmptyColumn = (pixels: Uint32Array, { width, height }: Size, background: number, x: number) => {
    for (let y = 0; y < height; y++) {
        if (isPixelBusy(pixels[x + y * width], background)) {
            return false
        }
    }

    return true
}

const getEmptyEdgeWidth = (pixels: Uint32Array, size: Size, background: number) => {
    const { width } = size

    let left = 0

    while (left < width && isEmptyColumn(pixels, size, background, left)) {
        left++
    }

    let right = 0

    while (right < width - left && isEmptyColumn(pixels, size, background, width - 1 - right)) {
        right++
    }

    return Math.min(left, right)
}

const cropHorizontally = (source: HTMLCanvasElement, trim: number) => {
    const destination = document.createElement(Tag.Canvas)
    destination.width = source.width - trim * 2
    destination.height = source.height

    const ctx = getContext(destination)

    ctx.drawImage(source, -trim, 0)

    return destination
}

const Export = {
    asPng(canvas: HTMLCanvasElement, options: PngOptions): void {
        const { ratio, title, prepare } = options
        const defaultName = options.defaultName && options.defaultName.length > 0
            ? options.defaultName
            : TextResources.defaultImageName
        const imageName = title.length > 0 ? title : defaultName

        requestAnimationFrame(() => {
            prepare?.()

            const { source, ctx } = copyCanvas(canvas, options)
            const pixels = readPixels(ctx, canvas.width, canvas.height)

            if (!pixels) {
                return
            }

            const emptyWidth = getEmptyEdgeWidth(pixels, canvas, 0)
            const margin = Math.round(PNG_MARGIN * ratio)
            const trim = emptyWidth > margin ? emptyWidth - margin : emptyWidth

            cropHorizontally(source, trim).toBlob(blob => {
                if (blob) {
                    void Export.saveAs(
                        imageName + '.png',
                        blob,
                        { accept: { 'image/png': '.png' } },
                    )
                }
            }, 'image/png')
        })
    },

    asCsv(charts: ChartItem[], title: string, texts: Texts = TextResources, locale?: string): void {
        const blocks = charts.map(chart => {
            const table = getTableRows(chart, () => false, texts, locale)
            const { headers, values } = table

            const headerRow = ['', ...headers.map(header => header.display)]
            const rows = values.map(row => [row.name, ...headers.map(header => row.values.get(header.value))])
            const totalsRow = ['', ...getTotals(table)]

            return [headerRow, ...rows, totalsRow]
                .map(row => row.map(escapeCsvValue).join(','))
                .join('\n')
        })

        const csv = blocks.join('\n\n')

        void Export.saveAs(
            (title || texts.defaultTableName) + '.csv',
            new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }),
            { accept: { 'text/csv': '.csv' } },
        )
    },

    async saveAs(name: string, blob: Blob, type: FilePickerAcceptType): Promise<void> {
        const saveFilePicker = Reflect.get(window, 'showSaveFilePicker') as typeof window.showSaveFilePicker | undefined

        if (saveFilePicker) {
            try {
                const fileHandle = await saveFilePicker({
                    suggestedName: name,
                    types: [type],
                    excludeAcceptAllOption: true,
                })

                const writableStream = await fileHandle.createWritable()

                await writableStream.write(blob)
                await writableStream.close()
            } catch (error) {
                if (!(error instanceof DOMException && error.name === 'AbortError')) {
                    console.error(error)
                }
            }

            return
        }

        const url = URL.createObjectURL(blob)

        const download = document.createElement(Tag.A)
        download.href = url
        download.download = name
        download.click()

        setTimeout(() => {
            URL.revokeObjectURL(url)
        }, REVOKE_DELAY)
    },
}

function readPixels(ctx: CanvasRenderingContext2D, width: number, height: number): Uint32Array | null {
    try {
        return new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer)
    } catch (error) {
        if (!(error instanceof DOMException && error.name === 'SecurityError')) {
            throw error
        }

        console.warn('OCharts: PNG export is unavailable because an image was loaded without CORS')

        return null
    }
}

export default Export