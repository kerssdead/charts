const path = require('path')
const TerserPlugin = require('terser-webpack-plugin')

const dist = path.resolve(__dirname, 'dist')

const RESERVED_PROPERTIES = [
    'OCharts',
    'default',
    '__esModule',
    'exports',
    'module',
    'define',
    'amd',

    'chart',
    'render',
    'whenReady',
    'destroy',
    'applySettings',
    'enableLegend',
    'enableTooltip',
    'enableOther',
    'enableMove',
    'staticMode',
    'disableInteractions',
    'disableMenu',
    'enableDebugMode',
    'baseColor',
    'title',
    'ariaLabel',
    'templateId',
    'valuePostfix',
    'decimals',
    'legendPlace',
    'fontFamily',
    'locale',
    'strings',
    'numberLocale',
    'width',
    'height',
    'pixelRatio',
    'canvas',
    'createCanvas',
    'loadImage',
    'contextMenu',
    'imageCrossOrigin',
    'isDarkThemeFunction',
    'onError',
    'type',
    'data',
    'charts',
    'columns',
    'isDivider',
    'condition',
    'id',
    'text',
    'action',

    'values',
    'value',
    'color',
    'colors',
    'label',
    'disabled',
    'hideInLegend',
    'pinned',
    'x',
    'y',
    'dash',
    'drawMode',
    'shortLabels',
    'simple',
    'yMax',
    'xTitle',
    'yTitle',
    'xType',
    'xScale',
    'yScale',
    'enableMerging',
    'innerRadius',
    'innerTitle',
    'labelPercent',
    'startAngle',
    'max',
    'min',
    'enableTrack',
    'disableStepLabels',
    'padding',
    'gap',
    'sectors',
    'key',
    'sortColumn',
    'sortDescending',
    'subLabel',
    'image',
    'parts',
    'barLabel',
    'cells',
    'expanded',
    'children',
    'stops',
    'leftLabel',
    'rightLabel',
    'percentageMode',
    'xLabels',
    'yLabels',
    'smooth',
    'alive',
    'radius',
    'disableAxes',
    'resolution',
    'opacity',
    'rows',

    'exportPNG',
    'decomposeToTable',
    'reset',
    'exportCSV',
    'other',
    'noLabel',
    'dataAsTable',
    'total',
    'noData',
    'somethingWentWrong',
    'noValue',
    'name',
    'share',
    'filter',
    'copy',
    'copied',
    'copyFailed',
    'saveCsv',
    'close',
    'defaultImageName',
    'defaultTableName',
    'sortAscending',
    'sortDescending',

    'fr',
    'de',
    'es',
    'pt',
    'zh',
    'zh-hant',
    'zh-tw',
    'zh-hk',
    'zh-mo',
    'ja',
    'ru',
    'ko',
    'it',
    'nl',
    'tr',
    'ar',
    'hi',
    'pl',

    'ChartType',
    'LegendPlace',
    'LineDrawMode',
    'PlotAxisType',
    'PlotScaleType',
    'PlotType',
    'Plot',
    'Pie',
    'Gauge',
    'TreeMap',
    'SegmentedBar',
    'TreeBar',
    'HeatMap',
    'Bottom',
    'Left',
    'Top',
    'Right',
    'Number',
    'Date',
    'Text',
    'Line',
    'AttentionLine',
    'Column',
    'Bar',
    'StackingColumn',
    'Area',
    'Straight',
    'Smooth',
    'Category',
    'Linear',
    'Log',

    'element',
    'size',
    'theme',
    'input',
    'settings',
    'detail',
    'bubbles',
    'cancelable',
    'passive',
    'once',
    'capture',
    'signal',
    'roundRect',
    'letterSpacing',
    'showSaveFilePicker',
    'suggestedName',
    'types',
    'accept',
    'createWritable',
    'write',
    'close',
    'showModal',
    'replaceChildren',
    'willReadFrequently',
    'actualBoundingBoxAscent',
    'actualBoundingBoxDescent',
    'fontBoundingBoxAscent',
    'fontBoundingBoxDescent',
    'maximumFractionDigits',
    'minimumFractionDigits',
    'notation',
    'compactDisplay',
    'numeric',
    'sensitivity',
    'light',
    'dark'
]

const base = {
    entry: './src/OCharts.ts',
    mode: 'production',
    devtool: 'source-map',
    cache: { type: 'filesystem' },
    module: {
        rules: [
            {
                test: /\.tsx?$/,
                use: {
                    loader: 'ts-loader',
                    options: {
                        transpileOnly: true,
                        compilerOptions: { module: 'ESNext', moduleResolution: 'bundler' }
                    }
                },
                exclude: /node_modules/,
            }
        ],
    },
    resolve: {
        extensions: ['.tsx', '.ts', '.js'],
        alias: {
            '@': path.resolve(__dirname, 'src')
        }
    },
    optimization: {
        minimize: true,
        minimizer: [
            new TerserPlugin({
                // https://terser.org/docs/options/
                extractComments: false,
                terserOptions: {
                    ecma: 2021,
                    toplevel: true,
                    compress: {
                        passes: 3,
                        pure_getters: true,
                        unsafe_arrows: true,
                        unsafe_methods: true
                    },
                    mangle: {
                        properties: {
                            reserved: RESERVED_PROPERTIES,
                            keep_quoted: true
                        }
                    },
                    format: {
                        comments: false
                    }
                },
            })
        ]
    }
}

const umd = {
    ...base,
    name: 'umd',
    output: {
        path: dist,
        filename: 'ocharts.js',
        clean: true,
        library: {
            name: 'OCharts',
            type: 'umd',
            export: 'default'
        },
        globalObject: 'this'
    }
}

const esm = {
    ...base,
    name: 'esm',
    dependencies: ['umd'],
    output: {
        path: dist,
        filename: 'ocharts.esm.js',
        library: { type: 'module' }
    },
    experiments: { outputModule: true }
}

const dev = {
    ...umd,
    name: 'dev',
    mode: 'development',
    output: { ...umd.output, clean: false },
    optimization: { minimize: false }
}

module.exports = (env = {}) => env.dev ? dev : [umd, esm]