import ksicRaw from '../../data/ksic11.json' with { type: 'json' }
import type { CodeCheck, CodeCheckStatus, SectionResult } from '../../shared/schema.ts'

export type KsicEntry = { code: string; name: string }

export const ksicTable: KsicEntry[] = ksicRaw as KsicEntry[]

export const IPC_PATTERN = /^[A-H]\d{2}[A-Z](\s?\d{1,4}\/\d{2,6})?$/

export const checkIpcFormat = (code: string): CodeCheckStatus => (IPC_PATTERN.test(code.trim()) ? 'formatOk' : 'formatError')

// "C26294" (section letter + 5 digits) and "26294" refer to the same KSIC class.
export const normalizeKsicCode = (code: string) => code.replace(/\s+/g, '').replace(/^[A-U](?=\d{5}$)/i, '')

export function checkKsic(code: string, table: KsicEntry[] = ksicTable): CodeCheck {
  if (table.length === 0) return { code, status: 'unverified', officialName: null }
  const key = normalizeKsicCode(code)
  const hit = table.find((e) => e.code === key)
  return hit ? { code, status: 'verified', officialName: hit.name } : { code, status: 'notFound', officialName: null }
}

export function verifyCodes(r: SectionResult, table: KsicEntry[] = ksicTable): SectionResult {
  if (r.id === 'ksic') {
    const codeChecks = r.data.codes.map((c) => checkKsic(c.code, table))
    const codes = r.data.codes.map((c, i) => ({ ...c, name: codeChecks[i].officialName ?? c.name }))
    return { ...r, data: { ...r.data, codes }, codeChecks }
  }
  if (r.id === 'ipc') {
    return { ...r, codeChecks: r.data.codes.map((c) => ({ code: c.code, status: checkIpcFormat(c.code), officialName: null })) }
  }
  return r
}
