import { describe, expect, it } from 'vitest'
import type { Insights, SectionDataMap, SectionResult, Source } from './schema.ts'
import { calcCagr, cagrCheck, domainCount, evidenceLevel, keepKnownEvidence, sanitizeSection } from './verify.ts'

type Estimate = SectionDataMap['market']['estimates'][number]

const estimate = (p: Partial<Estimate>): Estimate => ({
  publisher: 'X', scope: '', baseYear: 2024, baseValueUsdB: 1, forecastYear: 2030, forecastValueUsdB: 2,
  publishedCagrPct: null, sourceIds: [], ...p,
})

describe('calcCagr', () => {
  it('computes ((forecast/base)^(1/years) - 1) * 100', () => {
    expect(calcCagr(100, 200, 2020, 2030)).toBeCloseTo(7.177, 3)
    expect(calcCagr(1.8, 3.5, 2024, 2030)).toBeCloseTo(11.72, 2)
  })

  it('returns null when a value is missing or the period/values are not positive', () => {
    expect(calcCagr(null, 2, 2024, 2030)).toBeNull()
    expect(calcCagr(1, 2, 2024, null)).toBeNull()
    expect(calcCagr(1, 2, 2030, 2030)).toBeNull()
    expect(calcCagr(1, 2, 2031, 2030)).toBeNull()
    expect(calcCagr(0, 2, 2024, 2030)).toBeNull()
    expect(calcCagr(1, -2, 2024, 2030)).toBeNull()
  })
})

describe('cagrCheck', () => {
  it('flags a gap of 1%p or more between published and calculated CAGR', () => {
    const r = cagrCheck(estimate({ baseYear: 2024, baseValueUsdB: 0.833, forecastYear: 2032, forecastValueUsdB: 1.335, publishedCagrPct: 7.1 }))
    expect(r.calculated).toBeCloseTo(6.07, 2)
    expect(r.mismatch).toBe(true)
  })

  it('treats exactly 1%p as a mismatch and less than that as fine', () => {
    const e = { baseYear: 2020, baseValueUsdB: 100, forecastYear: 2021, forecastValueUsdB: 110 }
    expect(cagrCheck(estimate({ ...e, publishedCagrPct: 9 })).mismatch).toBe(true)
    expect(cagrCheck(estimate({ ...e, publishedCagrPct: 9.01 })).mismatch).toBe(false)
    expect(cagrCheck(estimate({ ...e, publishedCagrPct: 10.5 })).mismatch).toBe(false)
  })

  it('does not flag when either value is unavailable', () => {
    expect(cagrCheck(estimate({ publishedCagrPct: null })).mismatch).toBe(false)
    expect(cagrCheck(estimate({ baseValueUsdB: null, publishedCagrPct: 50 })).mismatch).toBe(false)
  })
})

describe('evidence badge', () => {
  const sources: Source[] = [
    { id: 'S1', url: 'https://www.a.com/1', title: '' },
    { id: 'S2', url: 'https://a.com/2', title: '' },
    { id: 'S3', url: 'https://b.org/', title: '' },
    { id: 'S4', url: 'javascript:alert(1)', title: '' },
  ]

  it('counts distinct domains, treating www. as the same domain', () => {
    expect(domainCount(['S1', 'S2'], sources)).toBe(1)
    expect(domainCount(['S1', 'S2', 'S3'], sources)).toBe(2)
  })

  it('maps the domain count to multi / single / none', () => {
    expect(evidenceLevel(['S1', 'S3'], sources)).toBe('multi')
    expect(evidenceLevel(['S1', 'S2'], sources)).toBe('single')
    expect(evidenceLevel([], sources)).toBe('none')
    expect(evidenceLevel(['S9', 'S4'], sources)).toBe('none')
  })
})

describe('sanitizeSection', () => {
  it('removes unknown sourceIds and non-http sources with the ids pointing to them', () => {
    const r = sanitizeSection({
      id: 'market', model: 'm', generatedAt: '', isMock: false,
      sources: [{ id: 'S1', url: 'https://a.com/', title: 'a' }, { id: 'S2', url: 'javascript:alert(1)', title: 'x' }],
      data: { summary: '', estimates: [estimate({ sourceIds: ['S1', 'S2', 'S9', 'S1'] })] },
    })
    expect(r.sources.map((s) => s.id)).toEqual(['S1'])
    expect(r.id === 'market' && r.data.estimates[0].sourceIds).toEqual(['S1'])
  })

  it('clamps supply chain scores to 1–5 integers', () => {
    const risk = { item: 'i', risk: 'r', dependentCountries: [], mitigation: 'm', sourceIds: [] }
    const r = sanitizeSection({
      id: 'supplyChain', model: 'm', generatedAt: '', isMock: false, sources: [],
      data: { summary: '', risks: [{ ...risk, likelihood: 7, impact: 0 }, { ...risk, likelihood: 2.6, impact: -3 }] },
    } as SectionResult)
    expect(r.id === 'supplyChain' && r.data.risks.map((k) => [k.likelihood, k.impact])).toEqual([[5, 1], [3, 1]])
  })
})

describe('keepKnownEvidence', () => {
  it('drops evidence ids that were not part of the analysis and dedupes', () => {
    const d: Insights = {
      headline: '', summary: '', dataGaps: [],
      opportunities: [{ title: '', detail: '', evidence: ['market', 'ipc', 'market'] }],
      risks: [{ title: '', detail: '', evidence: ['trends'] }],
      recommendations: [{ title: '', why: '', horizon: '단기', nextStep: '', evidence: ['market', 'trends'] }],
    }
    const out = keepKnownEvidence(d, new Set(['market', 'trends']))
    expect(out.opportunities[0].evidence).toEqual(['market'])
    expect(out.risks[0].evidence).toEqual(['trends'])
    expect(out.recommendations[0].evidence).toEqual(['market', 'trends'])
  })
})
