import { describe, expect, it } from 'vitest'
import { decodeCsv, extractKsic, parseCsv, resolveColumn } from './ksic-csv.ts'

describe('decodeCsv', () => {
  it('reads UTF-8 and strips the BOM', () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('코드,항목명\n26294,전자감지장치 제조업\n')])
    const { text, encoding } = decodeCsv(bytes)
    expect(encoding).toBe('utf-8')
    expect(text.startsWith('코드')).toBe(true)
  })

  it('falls back to CP949 when the bytes are not valid UTF-8', () => {
    // "26294,가각\n" in CP949: 가 = B0A1, 각 = B0A2
    const bytes = new Uint8Array([...new TextEncoder().encode('26294,'), 0xb0, 0xa1, 0xb0, 0xa2, 0x0a])
    const { text, encoding } = decodeCsv(bytes)
    expect(encoding).toBe('cp949')
    expect(text).toBe('26294,가각\n')
  })
})

describe('parseCsv', () => {
  it('handles quoted commas, escaped quotes, CRLF and blank lines', () => {
    const rows = parseCsv('코드,항목명\r\n"27219","기타 측정, 시험 ""정밀""기기"\r\n\r\n26294,전자감지장치 제조업')
    expect(rows).toEqual([
      ['코드', '항목명'],
      ['27219', '기타 측정, 시험 "정밀"기기'],
      ['26294', '전자감지장치 제조업'],
    ])
  })
})

describe('resolveColumn', () => {
  const header = ['분류단계', '분류코드', '분류명']

  it('accepts a 1-based number or a header name', () => {
    expect(resolveColumn(header, '2', [])).toBe(1)
    expect(resolveColumn(header, '분류명', [])).toBe(2)
    expect(resolveColumn(header, '코드', [])).toBe(1)
  })

  it('falls back to patterns and explains failures', () => {
    expect(resolveColumn(header, undefined, [/코드/])).toBe(1)
    expect(() => resolveColumn(header, '9', [])).toThrow('범위')
    expect(() => resolveColumn(header, '없는열', [])).toThrow('찾지 못했습니다')
  })
})

describe('extractKsic', () => {
  it('keeps only 5-digit codes, strips section letters, dedupes and sorts', () => {
    const rows = [
      ['C', '제조업'],
      ['26', '전자부품, 컴퓨터, 영상, 음향 및 통신장비 제조업'],
      ['2629', '기타 전자부품 제조업'],
      ['C27219', '기타 측정, 시험, 항해, 제어 및 정밀기기 제조업'],
      ['26294', '전자감지장치 제조업'],
      ['26294', '전자감지장치 제조업'],
      ['01110', '곡물 및 기타 식량작물 재배업'],
      ['30000', ''],
    ]
    const r = extractKsic(rows, 0, 1)
    expect(r.entries.map((e) => e.code)).toEqual(['01110', '26294', '27219'])
    expect(r.duplicates).toBe(1)
    expect(r.skipped).toBe(4)
    expect(r.maybeLostZero).toBe(1)
  })
})
