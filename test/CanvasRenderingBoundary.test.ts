import path from 'node:path'

import ts from 'typescript'

const root = process.cwd()

const entryPoints = [
    'src/ChartDefinitions.ts',
    'src/builders/QueueItemsBuilder.ts',
    'src/render/Queue.ts',
    'src/render/RenderingBackend.ts',
]

describe('Canvas rendering boundary', () => {
    it('Should keep chart calculations, builders, render items and queue outside Canvas drawing modules', () => {
        const configPath = path.join(root, 'tsconfig.json')
        const config = ts.readConfigFile(configPath, ts.sys.readFile)
        const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
        const program = ts.createProgram(
            entryPoints.map(entry => path.join(root, entry)),
            { ...parsed.options, noEmit: true },
        )
        const canvasRoot = `${ path.resolve(root, 'src/render/canvas') }${ path.sep }`
        const canvasDependencies = program.getSourceFiles()
            .map(source => path.resolve(source.fileName))
            .filter(file => file.startsWith(canvasRoot))

        expect(canvasDependencies)
            .toEqual([])
    })
})