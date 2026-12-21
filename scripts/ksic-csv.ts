import { normalizeKsicCode, type KsicEntry } from '../server/lib/codes.ts'

export const KSIC11_DETAIL_COUNT = 1205

export function decodeCsv(bytes: Uint8Array): { text: string; encoding: 'utf-8' | 'cp949' } {
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, ''), encoding: 'utf-8' }
  } catch {
    // WHATWG "euc-kr" is the windows-949 (CP949) superset.
    return { text: new TextDecoder('euc-kr').decode(bytes), encoding: 'cp949' }
  }
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += ch
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

// A column is either a 1-based number or (part of) a header name.
export function resolveColumn(header: string[], spec: string | undefined, fallbacks: RegExp[]): number {
  const names = header.map((h) => h.trim())
  if (spec) {
    if (/^\d+$/.test(spec)) {
      const idx = Number(spec) - 1
      if (idx < 0 || idx >= names.length) throw new Error(`열 번호 ${spec}이(가) 범위를 벗어났습니다. 열 수: ${names.length}`)
      return idx
    }
    const exact = names.indexOf(spec)
    const idx = exact >= 0 ? exact : names.findIndex((h) => h.includes(spec))
    if (idx < 0) throw new Error(`"${spec}" 열을 찾지 못했습니다. 첫 줄의 열: ${names.join(', ')}`)
    return idx
  }
  for (const re of fallbacks) {
    const idx = names.findIndex((h) => re.test(h))
    if (idx >= 0) return idx
  }
  throw new Error(`열을 자동으로 찾지 못했습니다. --code, --name으로 지정해 주세요. 첫 줄의 열: ${names.join(', ')}`)
}

export type ParseResult = { entries: KsicEntry[]; skipped: number; duplicates: number; maybeLostZero: number }

export function extractKsic(rows: string[][], codeCol: number, nameCol: number): ParseResult {
  const seen = new Map<string, KsicEntry>()
  let skipped = 0
  let duplicates = 0
  let maybeLostZero = 0
  for (const row of rows) {
    const code = normalizeKsicCode(row[codeCol] ?? '')
    const name = (row[nameCol] ?? '').trim()
    if (!/^\d{5}$/.test(code) || !name) {
      if (/^\d{4}$/.test(code)) maybeLostZero++
      skipped++
      continue
    }
    if (seen.has(code)) { duplicates++; continue }
    seen.set(code, { code, name })
  }
  const entries = [...seen.values()].sort((a, b) => a.code.localeCompare(b.code))
  return { entries, skipped, duplicates, maybeLostZero }
}
