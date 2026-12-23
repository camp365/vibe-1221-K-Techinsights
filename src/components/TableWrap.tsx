import { useLayoutEffect, useRef, type ReactNode, type TableHTMLAttributes } from 'react'
import { naText } from '../../shared/format.ts'
import { useLanguage } from '../lib/language.ts'

const CELL_PADDING = 32
const LONG_TEXT_MAX = 320
const LONG_TEXT_MIN = 240
// Count line breaks as if the body text were laid out at the width used for long-text columns.
const REFERENCE_WIDTH = LONG_TEXT_MIN - CELL_PADDING
// A column counts as long-text only when its body wraps more than once at that width.
const LONG_TEXT_LINE_BREAKS = 2

let measureContext: CanvasRenderingContext2D | null = null

function prepareProbe(cell: HTMLElement, probe: HTMLDivElement) {
  const style = getComputedStyle(cell)
  probe.style.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  probe.style.lineHeight = style.lineHeight
  probe.style.whiteSpace = style.whiteSpace
  probe.style.overflowWrap = style.overflowWrap
  probe.style.wordBreak = style.wordBreak
  probe.style.padding = '0'
  probe.className = cell.className
  probe.replaceChildren(...[...cell.childNodes].map((node) => node.cloneNode(true)))
}

function linesOf(node: Node) {
  const range = document.createRange()
  range.selectNodeContents(node)
  const tops = [...range.getClientRects()]
    .filter((rect) => rect.width > 0 && rect.height > 0)
    .map((rect) => rect.top)
    .sort((a, b) => a - b)
  // Rectangles on the same line can start at slightly different heights, so group nearby tops.
  const lines: number[] = []
  for (const top of tops) {
    if (lines.length === 0 || top - lines[lines.length - 1] > 4) lines.push(top)
  }
  return lines.length
}

function countLineBreaks(cell: HTMLElement, probe: HTMLDivElement) {
  prepareProbe(cell, probe)
  // A block placed on its own line, such as a label under a value, is not counted as a line break caused by text length.
  const blocks = [...probe.querySelectorAll<HTMLElement>('*')].filter((el) => {
    const display = getComputedStyle(el).display
    return (display === 'block' || display === 'list-item' || display === 'flex') && (el.textContent ?? '').trim() !== ''
  })
  const parts: Node[] = blocks.length > 0 ? blocks.filter((el) => !blocks.some((other) => other !== el && el.contains(other))) : [probe]
  const directText = [...probe.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '')
  let breaks = Math.max(0, ...parts.map((part) => linesOf(part) - 1))
  if (blocks.length > 0 && directText) {
    const direct = document.createElement('span')
    for (const node of probe.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) direct.appendChild(node.cloneNode(true))
    }
    probe.appendChild(direct)
    breaks = Math.max(breaks, linesOf(direct) - 1)
    direct.remove()
  }
  return breaks
}

// Measure inside a cloned table cell so line breaks match the rendered table cell.
function createCellMeasurer(table: HTMLTableElement, cell: HTMLElement) {
  const holder = document.createElement('table')
  holder.className = table.className
  holder.style.position = 'fixed'
  holder.style.visibility = 'hidden'
  holder.style.pointerEvents = 'none'
  holder.style.left = '0'
  holder.style.top = '0'
  holder.style.tableLayout = 'fixed'
  holder.setAttribute('aria-hidden', 'true')
  const col = document.createElement('col')
  const colgroup = document.createElement('colgroup')
  colgroup.appendChild(col)
  holder.appendChild(colgroup)
  const clone = cell.cloneNode(true) as HTMLTableCellElement
  const row = document.createElement('tr')
  row.appendChild(clone)
  const body = document.createElement('tbody')
  body.appendChild(row)
  holder.appendChild(body)
  ;(table.parentElement ?? document.body).appendChild(holder)

  return {
    linesAt(columnWidth: number) {
      holder.style.width = `${columnWidth}px`
      col.style.width = `${columnWidth}px`
      clone.style.width = `${columnWidth}px`
      // Total rendered lines, including lines created by blocks, because those lines also increase row height.
      return linesOf(clone)
    },
    remove() {
      holder.remove()
    },
  }
}

// Find the narrowest column width whose body keeps the same number of lines as it has at the long-text width.
function narrowestWidthKeepingLines(table: HTMLTableElement, cells: HTMLElement[], lower: number) {
  if (cells.length === 0 || lower >= LONG_TEXT_MIN) return LONG_TEXT_MIN
  const measurers = cells.map((cell) => createCellMeasurer(table, cell))
  try {
    const baseline = measurers.map((measurer) => measurer.linesAt(LONG_TEXT_MIN))
    const keepsLines = (columnWidth: number) =>
      measurers.every((measurer, index) => measurer.linesAt(columnWidth) <= baseline[index])

    if (keepsLines(lower)) return lower
    // Line counts do not increase as the width grows, so binary search finds the narrowest width that keeps the baseline line count.
    let low = lower + 1
    let high = LONG_TEXT_MIN
    while (low < high) {
      const middle = Math.floor((low + high) / 2)
      if (keepsLines(middle)) high = middle
      else low = middle + 1
    }
    const width = low
    // Percentage column widths can round down slightly, so keep a small margin.
    return Math.min(LONG_TEXT_MIN, width + 2)
  } finally {
    measurers.forEach((measurer) => measurer.remove())
  }
}

const textWidthCache = new Map<string, number>()

function textWidth(text: string, font: string) {
  const key = `${font}\u0000${text}`
  const cached = textWidthCache.get(key)
  if (cached !== undefined) return cached
  measureContext ??= document.createElement('canvas').getContext('2d')
  let width = text.length * 8
  if (measureContext) {
    measureContext.font = font
    width = measureContext.measureText(text).width
  }
  if (textWidthCache.size > 20000) textWidthCache.clear()
  textWidthCache.set(key, width)
  return width
}

type SizedColumns = {
  key: string
  widths: string[]
  minWidth: string
  wrapperWidth: number
}

// Reuse column widths when the table content, language, and available width have not changed.
const sizedColumns = new WeakMap<HTMLTableElement, SizedColumns>()
// Reuse widths calculated for the same content when that language is displayed again.
const columnsByContent = new Map<string, { widths: string[]; minWidth: string }>()

function sizingKey(table: HTMLTableElement, wrapper: HTMLElement) {
  const cell = table.rows[0]?.cells[0]
  const style = cell ? getComputedStyle(cell) : null
  const font = style ? `${style.fontWeight} ${style.fontSize} ${style.fontFamily} ${style.wordBreak}` : ''
  // Column widths are written into the colgroup, so the content signature uses the cells only.
  const content = [...table.rows]
    .map((row) => [...row.cells].map((cell) => cell.textContent ?? '').join('\u0001'))
    .join('\u0002')
  const lang = table.closest('[data-language-pane]')?.getAttribute('data-language-pane') ?? document.documentElement.lang
  return [lang, document.documentElement.dataset.theme ?? '', wrapper.clientWidth, table.className, font, content].join('|')
}

const observedTables = new Set<HTMLTableElement>()
let fontListenerAdded = false

// Web fonts can finish loading after the first measurement, so measure again with the loaded font.
function recalculateAfterFontLoad() {
  if (fontListenerAdded || typeof document === 'undefined' || !document.fonts) return
  fontListenerAdded = true
  document.fonts.addEventListener('loadingdone', () => {
    textWidthCache.clear()
    columnsByContent.clear()
    for (const table of observedTables) {
      if (!table.isConnected) {
        observedTables.delete(table)
        continue
      }
      sizedColumns.delete(table)
      sizeColumns(table)
    }
  })
}

function rememberColumns(key: string, widths: string[], minWidth: string) {
  if (columnsByContent.size > 300) {
    const oldest = columnsByContent.keys().next().value
    if (oldest !== undefined) columnsByContent.delete(oldest)
  }
  columnsByContent.set(key, { widths, minWidth })
}

function applySizedColumns(table: HTMLTableElement, widths: string[], minWidth: string) {
  let colgroup = table.querySelector(':scope > colgroup')
  if (!colgroup) {
    colgroup = document.createElement('colgroup')
    table.prepend(colgroup)
  }
  colgroup.replaceChildren(
    ...widths.map((width) => {
      const col = document.createElement('col')
      col.style.width = width
      return col
    }),
  )
  table.style.tableLayout = 'fixed'
  table.style.width = '100%'
  table.style.minWidth = minWidth
}

// Share the table width by how much text each column holds.
// Header text may wrap, and columns with long body text get more room so their lines stay readable.
function sizeColumns(table: HTMLTableElement) {
  const wrapper = table.parentElement
  if (!wrapper) return
  const key = sizingKey(table, wrapper)
  const own = sizedColumns.get(table)
  const previous = own?.key === key ? undefined : columnsByContent.get(key)
  const cached = own?.key === key
    ? own
    : previous
      ? { key, widths: previous.widths, minWidth: previous.minWidth, wrapperWidth: wrapper.clientWidth }
      : undefined
  if (cached?.key === key) {
    sizedColumns.set(table, { key, widths: cached.widths, minWidth: cached.minWidth, wrapperWidth: wrapper.clientWidth })
    const current = [...table.querySelectorAll(':scope > colgroup > col')].map((col) => (col as HTMLElement).style.width)
    if (current.join('|') !== cached.widths.join('|') || table.style.minWidth !== cached.minWidth) {
      applySizedColumns(table, cached.widths, cached.minWidth)
    }
    return
  }
  const rows = [...table.rows]
  const columnCount = Math.max(0, ...rows.map((row) => row.cells.length))
  if (columnCount === 0) return

  const fontOf = (el: Element) => {
    const style = getComputedStyle(el)
    return `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  }
  const font = fontOf(rows.find((row) => row.parentElement?.tagName === 'TBODY')?.cells[0] ?? table)
  const headerFont = fontOf(rows[0]?.cells[0] ?? table)
  const longestWord = Array<number>(columnCount).fill(0)
  const fullText = Array<number>(columnCount).fill(0)
  const lineBreaks = Array<number>(columnCount).fill(0)
  const bodyCells: HTMLElement[][] = Array.from({ length: columnCount }, () => [])
  const probe = document.createElement('div')
  probe.style.position = 'fixed'
  probe.style.visibility = 'hidden'
  probe.style.pointerEvents = 'none'
  probe.style.left = '0'
  probe.style.top = '0'
  probe.style.width = `${REFERENCE_WIDTH}px`
  probe.setAttribute('aria-hidden', 'true')
  // Keep the probe inside the table container so report list styles apply to copied content.
  wrapper.appendChild(probe)

  for (const row of rows) {
    const isHeader = row.parentElement?.tagName === 'THEAD'
    ;[...row.cells].forEach((cell, i) => {
      if (i >= columnCount || cell.colSpan > 1) return
      const text = (cell.textContent ?? '').trim()
      const cellFont = isHeader || cell.tagName === 'TH' ? headerFont : font
      // Japanese text has no spaces, so measure CJK characters individually because lines can break between them.
      for (const word of text.split(/\s+/)) {
        const parts = word.split(/(?<=[\u3040-\u30ff\u3400-\u9fff])|(?=[\u3040-\u30ff\u3400-\u9fff])/u)
        for (const part of parts) {
          if (part) longestWord[i] = Math.max(longestWord[i], textWidth(part, cellFont))
        }
      }
      if (isHeader) return
      bodyCells[i].push(cell)
      fullText[i] = Math.max(fullText[i], textWidth(text, cellFont))
      probe.style.width = `${REFERENCE_WIDTH}px`
      lineBreaks[i] = Math.max(lineBreaks[i], countLineBreaks(cell, probe))
    })
  }

  const header = rows.find((row) => row.parentElement?.tagName === 'THEAD')
  const isLong = (i: number) => lineBreaks[i] >= LONG_TEXT_LINE_BREAKS
  const compactMinimum = longestWord.map((word, i) => {
    const wordWidth = Math.ceil(word + CELL_PADDING)
    const headerText = header?.cells[i]?.textContent?.trim() ?? ''
    const headerWidth = Math.min(textWidth(headerText, headerFont) + CELL_PADDING, 110)
    const contentWidth = Math.min(fullText[i] + CELL_PADDING, 150)
    return Math.max(wordWidth, headerWidth, contentWidth)
  })
  const minimum = compactMinimum.map((compact, i) => {
    const wordWidth = Math.ceil(longestWord[i] + CELL_PADDING)
    if (!isLong(i)) return compact
    // Give a long-text column only as much width as it needs to keep the line count it has at 240px.
    return Math.max(wordWidth, narrowestWidthKeepingLines(table, bodyCells[i], Math.min(compact, LONG_TEXT_MIN)))
  })
  probe.remove()
  const desired = minimum.map((min, i) => {
    if (isLong(i)) {
      return Math.max(min, Math.min(LONG_TEXT_MAX, fullText[i] * 0.45 + CELL_PADDING))
    }
    return min
  })

  const available = wrapper.clientWidth
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
  let widths: number[]

  if (sum(desired) <= available) {
    const extra = available - sum(desired)
    const weights = desired.map((d, i) => (isLong(i) ? d : d * 0.25))
    const weightSum = sum(weights) || 1
    widths = desired.map((d, i) => d + (extra * weights[i]) / weightSum)
  } else if (sum(minimum) >= available) {
    widths = minimum
  } else {
    const room = available - sum(minimum)
    const gaps = desired.map((d, i) => Math.max(0, d - minimum[i]))
    const gapSum = sum(gaps) || 1
    widths = minimum.map((m, i) => m + (room * gaps[i]) / gapSum)
  }

  const total = sum(widths)
  const columnWidths = widths.map((w) => `${(w / total) * 100}%`)
  let minWidth = `${Math.ceil(Math.max(total, sum(minimum)))}px`
  if (total <= available + 1) minWidth = ''
  applySizedColumns(table, columnWidths, minWidth)
  const storedKey = sizingKey(table, wrapper)
  sizedColumns.set(table, {
    key: storedKey,
    widths: columnWidths,
    minWidth,
    wrapperWidth: wrapper.clientWidth,
  })
  rememberColumns(storedKey, columnWidths, minWidth)
}

export function DataTable({ children, ...props }: TableHTMLAttributes<HTMLTableElement> & { children?: ReactNode }) {
  const ref = useRef<HTMLTableElement>(null)
  useLayoutEffect(() => {
    const table = ref.current
    if (!table) return
    observedTables.add(table)
    recalculateAfterFontLoad()
    sizeColumns(table)
    const wrapper = table.parentElement
    if (!wrapper || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      // Ignore notifications when the observed width is unchanged, including changes caused by applying column widths.
      if (sizedColumns.get(table)?.wrapperWidth === wrapper.clientWidth) return
      sizeColumns(table)
    })
    observer.observe(wrapper)
    return () => {
      observer.disconnect()
      observedTables.delete(table)
    }
  }, [children])
  return <table ref={ref} {...props}>{children}</table>
}

export function TableWrap({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="max-w-full overflow-x-auto rounded-md border border-line bg-surface" role="region" aria-label={caption} tabIndex={0}>
      <DataTable className="data-table">
        <caption className="sr-only">{caption}</caption>
        {children}
      </DataTable>
    </div>
  )
}

export function Na({ value }: { value: string }) {
  const { language } = useLanguage()
  return value === naText(language) ? <span className="text-muted italic">{value}</span> : <>{value}</>
}
