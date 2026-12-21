import { clampScore, safeUrl } from './format.ts'
import type { Insights, SectionDataMap, SectionId, SectionResult, Source } from './schema.ts'

export const CAGR_TOLERANCE_PP = 1

export function calcCagr(
  baseValue: number | null, forecastValue: number | null, baseYear: number | null, forecastYear: number | null,
): number | null {
  if (baseValue == null || forecastValue == null || baseYear == null || forecastYear == null) return null
  const years = forecastYear - baseYear
  if (!(years > 0) || !(baseValue > 0) || !(forecastValue > 0)) return null
  const pct = ((forecastValue / baseValue) ** (1 / years) - 1) * 100
  return Number.isFinite(pct) ? pct : null
}

type MarketEstimate = SectionDataMap['market']['estimates'][number]

export function cagrCheck(e: MarketEstimate) {
  const calculated = calcCagr(e.baseValueUsdB, e.forecastValueUsdB, e.baseYear, e.forecastYear)
  const mismatch = calculated != null && e.publishedCagrPct != null
    && Math.abs(calculated - e.publishedCagrPct) >= CAGR_TOLERANCE_PP - 1e-9
  return { calculated, mismatch }
}

export const CAGR_MISMATCH_LABEL = '발표값과 계산값 차이'

export function hostOf(url: string): string | null {
  const safe = safeUrl(url)
  return safe ? new URL(safe).hostname.toLowerCase().replace(/^www\./, '') : null
}

export function domainCount(ids: string[], sources: Source[]): number {
  const hosts = new Set<string>()
  for (const id of new Set(ids)) {
    const s = sources.find((x) => x.id === id)
    const host = s && hostOf(s.url)
    if (host) hosts.add(host)
  }
  return hosts.size
}

export type EvidenceLevel = 'multi' | 'single' | 'none'

export const EVIDENCE_LABELS: Record<EvidenceLevel, string> = {
  multi: '출처 2곳 이상',
  single: '출처 1곳',
  none: '근거 없음 · 확인 필요',
}

export function evidenceLevel(ids: string[], sources: Source[]): EvidenceLevel {
  const n = domainCount(ids, sources)
  return n >= 2 ? 'multi' : n === 1 ? 'single' : 'none'
}

function filterSourceIds<T>(value: T, valid: Set<string>): T {
  if (Array.isArray(value)) return value.map((v) => filterSourceIds(v, valid)) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        k === 'sourceIds' && Array.isArray(v)
          ? [...new Set(v.filter((id): id is string => typeof id === 'string' && valid.has(id)))]
          : filterSourceIds(v, valid),
      ]),
    ) as T
  }
  return value
}

export function keepKnownEvidence(d: Insights, known: Set<SectionId>): Insights {
  const pick = (ids: SectionId[]) => [...new Set(ids.filter((id) => known.has(id)))]
  return {
    ...d,
    opportunities: d.opportunities.map((o) => ({ ...o, evidence: pick(o.evidence) })),
    risks: d.risks.map((o) => ({ ...o, evidence: pick(o.evidence) })),
    recommendations: d.recommendations.map((o) => ({ ...o, evidence: pick(o.evidence) })),
  }
}

// Drops non-http(s) sources, sourceIds that point to no source, and clamps AI risk scores to 1–5.
export function sanitizeSection(r: SectionResult): SectionResult {
  const sources = r.sources.flatMap((s) => {
    const url = safeUrl(s.url)
    return url ? [{ ...s, url }] : []
  })
  const valid = new Set(sources.map((s) => s.id))
  const out = { ...r, sources, data: filterSourceIds(r.data, valid) } as SectionResult
  if (out.id === 'supplyChain') {
    out.data = {
      ...out.data,
      risks: out.data.risks.map((k) => ({ ...k, likelihood: clampScore(k.likelihood), impact: clampScore(k.impact) })),
    }
  }
  return out
}
