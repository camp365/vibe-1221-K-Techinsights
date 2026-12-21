import { describe, expect, it } from 'vitest'
import { mockSection } from '../mocks/index.ts'
import { checkIpcFormat, checkKsic, normalizeKsicCode, verifyCodes, type KsicEntry } from './codes.ts'

const table: KsicEntry[] = [
  { code: '26294', name: '전자감지장치 제조업' },
  { code: '27219', name: '기타 측정, 시험, 항해, 제어 및 정밀기기 제조업' },
]

describe('IPC format check', () => {
  it.each(['G01H 1/00', 'G01H1/00', 'G01H 11/06', 'H04W 4/38', 'G06N 3/0464', 'G01H'])('accepts %s', (code) => {
    expect(checkIpcFormat(code)).toBe('formatOk')
  })

  it.each(['G06N3', 'g01h 1/00', 'Z01H 1/00', 'G01H 1/0', 'G01H  1/00', 'G1H 1/00', ''])('rejects "%s"', (code) => {
    expect(checkIpcFormat(code)).toBe('formatError')
  })
})

describe('KSIC check', () => {
  it('is unverified when the code table is empty', () => {
    expect(checkKsic('26294', [])).toEqual({ code: '26294', status: 'unverified', officialName: null })
  })

  it('returns the official name when the code exists', () => {
    expect(checkKsic('26294', table)).toEqual({ code: '26294', status: 'verified', officialName: '전자감지장치 제조업' })
  })

  it('accepts a leading section letter', () => {
    expect(normalizeKsicCode('C26294')).toBe('26294')
    expect(normalizeKsicCode(' c 26294 ')).toBe('26294')
    expect(checkKsic('C26294', table).status).toBe('verified')
  })

  it('reports codes missing from the table', () => {
    expect(checkKsic('99999', table).status).toBe('notFound')
    expect(checkKsic('2629', table).status).toBe('notFound')
  })
})

describe('verifyCodes', () => {
  it('marks every KSIC code unverified with an empty table and keeps the model names', () => {
    const r = verifyCodes(mockSection('ksic'), [])
    if (r.id !== 'ksic') throw new Error('unexpected id')
    expect(r.codeChecks?.every((c) => c.status === 'unverified')).toBe(true)
    expect(r.data.codes.map((c) => c.name)).toEqual((mockSection('ksic').data as { codes: { name: string }[] }).codes.map((c) => c.name))
  })

  it('replaces KSIC names with official names when verified', () => {
    const base = mockSection('ksic')
    if (base.id !== 'ksic') throw new Error('unexpected id')
    const input = { ...base, data: { ...base.data, codes: [{ code: 'C26294', name: '진동 센서 제조', reason: '', sourceIds: [] }] } }
    const r = verifyCodes(input, table)
    if (r.id !== 'ksic') throw new Error('unexpected id')
    expect(r.data.codes[0].name).toBe('전자감지장치 제조업')
    expect(r.codeChecks).toEqual([{ code: 'C26294', status: 'verified', officialName: '전자감지장치 제조업' }])
  })

  it('checks IPC format in the sample data, including the malformed code', () => {
    const r = verifyCodes(mockSection('ipc'))
    const statuses = Object.fromEntries(r.codeChecks!.map((c) => [c.code, c.status]))
    expect(statuses['G06N3']).toBe('formatError')
    expect(Object.values(statuses).filter((s) => s === 'formatOk').length).toBeGreaterThan(0)
  })
})
