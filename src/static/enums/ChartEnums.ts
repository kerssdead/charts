export enum ChartType {
    Plot = 'plot',

    Pie = 'pie',

    Gauge = 'gauge',

    TreeMap = 'tree-map',

    SegmentedBar = 'segmented-bar',

    TreeBar = 'tree-bar',

    HeatMap = 'heat-map',
}

export const enum ErrorType {
    NullContext = 'Can\'t find context',

    InvalidHexColor = 'Invalid hex color',

    UnknownPlotSlot = 'Unknown plot slot',

    InvalidGaugeRange = 'Gauge min is greater than max',
}

export const enum Events {
    Blur = 'blur',

    Click = 'click',

    Change = 'change',

    ContextMenu = 'contextmenu',

    Focus = 'focus',

    FocusOut = 'focusout',

    KeyDown = 'keydown',

    PointerDown = 'pointerdown',

    PointerEnter = 'pointerenter',

    PointerMove = 'pointermove',

    PointerLeave = 'pointerleave',

    Resize = 'resize',

    Scroll = 'scroll',

    Input = 'input',

    LostPointerCapture = 'lostpointercapture',

    Wheel = 'wheel',
}

export const enum Keys {
    ArrowDown = 'ArrowDown',

    ArrowLeft = 'ArrowLeft',

    ArrowRight = 'ArrowRight',

    ArrowUp = 'ArrowUp',

    ContextMenu = 'ContextMenu',

    End = 'End',

    Enter = 'Enter',

    Escape = 'Escape',

    F10 = 'F10',

    Home = 'Home',

    Space = ' ',

    Tab = 'Tab',
}

export const enum PrintEvents {
    Before = 'beforeprint',

    After = 'afterprint',
}

export const enum FontEvents {
    LoadingDone = 'loadingdone',
}

export enum LegendPlace {
    Bottom = 'bottom',

    Left = 'left',

    Top = 'top',

    Right = 'right',
}

export enum PlotAxisType {
    Number = 'number',

    Date = 'date',

    Text = 'text',
}

export enum PlotType {
    Line = 'line',

    AttentionLine = 'attention-line',

    Column = 'column',

    Bar = 'bar',

    StackingColumn = 'stacking-column',

    Area = 'area',
}

export enum LineDrawMode {
    Straight = 'straight',

    Smooth = 'smooth',
}

export const enum PlotOrientation {
    Vertical,

    Horizontal,
}

export enum PlotScaleType {
    Category = 'category',

    Linear = 'linear',

    Log = 'log',
}

export const enum TimeUnit {
    Second,

    Minute,

    Hour,

    Day,

    Month,

    Year,
}