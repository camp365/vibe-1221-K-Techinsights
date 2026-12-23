import {
  IPC_LOOKUP_URL, KSIC_LOOKUP_URL, TREND_STAGES,
  clampScore, codeStatus, fmtList, fmtNum, fmtPct, fmtPrice, fmtText, fmtYear, riskScore, rowsOf, safeUrl,
} from './format.ts'
import type { Language } from './language.ts'
import { MESSAGES } from './messages.ts'
import {
  SECTION_IDS,
  type AnalysisInput, type Insights, type InsightsResult, type SectionDataMap, type SectionId, type SectionResult,
} from './schema.ts'
import { CAGR_TOLERANCE_PP, cagrCheck, evidenceLevel } from './verify.ts'

export type ReportInput = {
  input: AnalysisInput
  results: Partial<Record<SectionId, SectionResult>>
  insights: InsightsResult | null
  createdAt: string
  language?: Language
}

type GlobalSource = { n: number; url: string; title: string }

export const escapeCell = (s: string) => s.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')

// Characters that would end or break a markdown link destination (or a table cell).
export const mdUrl = (url: string) =>
  url.replace(/[()<>|\s]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`)

const mdLinkText = (s: string) => s.replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim()

const ymd = (d: Date, sep = '') =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(sep)

const tableRow = (cells: string[]) => `| ${cells.map(escapeCell).join(' | ')} |`

function table(head: string[], rows: string[][]) {
  return [tableRow(head), `| ${head.map(() => '---').join(' | ')} |`, ...rows.map(tableRow)].join('\n')
}

function collectSources(results: ReportInput['results']) {
  const list: GlobalSource[] = []
  const byUrl = new Map<string, GlobalSource>()
  const local = new Map<SectionId, Map<string, GlobalSource>>()
  for (const id of SECTION_IDS) {
    const r = results[id]
    if (!r) continue
    const map = new Map<string, GlobalSource>()
    for (const s of r.sources) {
      const url = safeUrl(s.url)
      if (!url) continue
      let g = byUrl.get(url)
      if (!g) {
        g = { n: list.length + 1, url, title: s.title || url }
        list.push(g)
        byUrl.set(url, g)
      }
      map.set(s.id, g)
    }
    local.set(id, map)
  }
  return { list, local }
}

export const INSIGHT_HORIZONS = ['단기', '중기', '장기'] as const

// Markdown of the insight screen only: headline, summary, opportunities, risks, recommendations, data gaps.
export function buildInsightMarkdown(
  { topic, insights, failed, isMock, language = 'ko' }: {
    topic: string; insights: Insights; failed: SectionId[]; isMock: boolean; language?: Language
  },
): string {
  const t = MESSAGES[language]
  const ev = (ids: SectionId[]) => (ids.length ? t.insight.evidenceMarkdown(ids.map((i) => t.sections[i]).join(', ')) : t.insight.noEvidence)
  const out: string[] = []
  if (isMock) out.push(`**${t.format.mockNotice}**`, '')
  out.push(`# ${t.insight.markdownTitle(topic)}`, '', `## ${t.insight.headline}`, '', `**${insights.headline}**`, '', insights.summary, '')

  const list = (title: string, items: Insights['opportunities']) => {
    out.push(`## ${title}`, '')
    out.push(...(items.length ? items.map((o) => `- **${o.title}**: ${o.detail} (${ev(o.evidence)})`) : [`- ${t.insight.noItems}`]), '')
  }
  list(t.insight.opportunities, insights.opportunities)
  list(t.insight.risks, insights.risks)

  out.push(`## ${t.insight.recommendations}`, '')
  for (const h of INSIGHT_HORIZONS) {
    const recs = insights.recommendations.filter((r) => r.horizon === h)
    out.push(`### ${t.insight.horizons[h]}`, '')
    if (recs.length === 0) out.push(`- ${t.insight.noRecommendations}`, '')
    else out.push(...recs.flatMap((r) => [`- **${r.title}**: ${r.why}`, `  - ${t.insight.nextStep} ${r.nextStep}`, `  - ${ev(r.evidence)}`]), '')
  }

  const gaps = [
    ...insights.dataGaps.map((g) => `- ${g}`),
    ...failed.map((id) => `- ${t.insight.failedSection(t.sections[id])}`),
  ]
  out.push(`## ${t.insight.gaps}`, '', ...(gaps.length ? gaps : [`- ${t.insight.noGaps}`]), '')
  return out.join('\n')
}

export function reportFileName(topic: string, date = new Date()) {
  const name = topic
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[.\s]+$/, '')
  return `rnd-report_${name || 'untitled'}_${ymd(date)}.md`
}

export function buildReport({ input, results, insights, createdAt, language = 'ko' }: ReportInput): string {
  const t = MESSAGES[language]
  const { list: sources, local } = collectSources(results)
  const cagrText = (e: SectionDataMap['market']['estimates'][number]) => {
    const { calculated, mismatch } = cagrCheck(e)
    if (calculated == null) return t.report.cannotCalculate
    return mismatch ? `${fmtPct(calculated, language)} (${t.format.cagrMismatch})` : fmtPct(calculated, language)
  }
  const refs = (id: SectionId, ids: string[]) => {
    const map = local.get(id)
    const seen = new Set<number>()
    const out: string[] = []
    for (const sid of ids) {
      const g = map?.get(sid)
      if (!g || seen.has(g.n)) continue
      seen.add(g.n)
      out.push(`[[${g.n}]](${mdUrl(g.url)})`)
    }
    const badge = t.format.evidence[evidenceLevel(ids, results[id]?.sources ?? [])]
    return out.length ? `${badge} ${out.join(' ')}` : badge
  }

  const all = Object.values(results)
  const isMock = all.some((r) => r?.isMock) || Boolean(insights?.isMock)
  const models = [...new Set([...all.map((r) => r!.model), ...(insights ? [insights.model] : [])])]
  const modelText = isMock ? t.report.mockModel : models.join(', ') || t.report.none

  const out: string[] = []
  if (isMock) out.push(`**${t.format.mockNotice}**`, '')
  out.push(
    `# ${t.report.documentTitle(input.topic)}`,
    '',
    t.report.meta(ymd(new Date(createdAt), '-'), t.regions[input.region], modelText, sources.length),
    '',
  )

  const notIncluded = (id: SectionId) =>
    input.sections.includes(id) ? `_${t.report.failedSection}_` : `_${t.report.unselectedSection}_`

  out.push(`## 1. ${t.report.summary}`, '')
  if (insights) {
    out.push(`**${insights.data.headline}**`, '', insights.data.summary, '')
  } else {
    out.push(`_${t.report.insightMissing}_`, '')
  }

  const chapterTitle = (id: SectionId) => (id === 'products' ? t.report.productsChapter : t.sections[id])

  const section = (no: string, id: SectionId, body: (r: SectionResult) => string[]) => {
    out.push(`## ${no}. ${chapterTitle(id)}`, '')
    const r = results[id]
    if (!r) {
      out.push(notIncluded(id), '')
      return
    }
    out.push(r.data.summary, '', ...body(r), '')
  }

  section('2', 'market', (r) => r.id !== 'market' ? [] : [table(
    t.report.marketHead,
    r.data.estimates.map((e) => [
      e.publisher, e.scope, fmtYear(e.baseYear, language), fmtNum(e.baseValueUsdB, 2, language), fmtYear(e.forecastYear, language),
      fmtNum(e.forecastValueUsdB, 2, language), fmtPct(e.publishedCagrPct, language), cagrText(e), refs('market', e.sourceIds),
    ]),
  ), '', t.report.cagrNote(CAGR_TOLERANCE_PP, t.format.cagrMismatch)])

  section('3', 'competitors', (r) => r.id !== 'competitors' ? [] : [table(
    t.report.competitorHead,
    r.data.companies.map((c) => [
      c.name, fmtText(c.country, language), fmtText(c.position, language), fmtList(c.keyProducts, language), fmtList(c.strengths, language),
      fmtList(c.weaknesses, language), fmtText(c.recentMove, language), refs('competitors', c.sourceIds),
    ]),
  )])

  section('4', 'products', (r) => {
    if (r.id !== 'products') return []
    const items = r.data.items
    const specValue = (i: (typeof items)[number], key: string) => fmtText(i.specs.find((s) => s.key === key)?.value, language)
    return [table(
      [t.report.item, ...items.map((i) => i.name)],
      [
        [t.report.maker, ...items.map((i) => i.maker)],
        [t.report.price, ...items.map((i) => fmtPrice(i.priceMin, i.priceMax, i.currency, language))],
        [t.report.priceNote, ...items.map((i) => fmtText(i.priceNote, language))],
        ...r.data.specKeys.map((k) => [k, ...items.map((i) => specValue(i, k))]),
        [t.report.sources, ...items.map((i) => refs('products', i.sourceIds))],
      ],
    )]
  })

  out.push(`## 5. ${t.report.codesChapter}`, '')
  for (const [no, id, url] of [['5.1', 'ksic', KSIC_LOOKUP_URL], ['5.2', 'ipc', IPC_LOOKUP_URL]] as const) {
    out.push(`### ${no} ${t.sections[id]}`, '')
    const r = results[id]
    if (!r || (r.id !== 'ksic' && r.id !== 'ipc')) {
      out.push(notIncluded(id), '')
      continue
    }
    const rows = r.id === 'ksic'
      ? r.data.codes.map((c) => {
          const chk = codeStatus(r, c.code)
          return [c.code, chk.officialName ?? c.name, c.reason, t.format.codeStatus[chk.status], refs(id, c.sourceIds)]
        })
      : r.data.codes.map((c) => [c.code, c.title, c.reason, t.format.codeStatus[codeStatus(r, c.code).status], refs(id, c.sourceIds)])
    out.push(
      r.data.summary, '',
      table([t.report.code, id === 'ksic' ? t.report.codeName : t.report.codeContent, t.report.reason, t.report.verification, t.report.sources], rows), '',
      `${t.report.lookup} [${id === 'ksic' ? t.report.portal : 'WIPO IPC Publication'}](${url})`, '',
    )
  }

  section('6', 'trends', (r) => {
    if (r.id !== 'trends') return []
    return TREND_STAGES.flatMap((stage) => {
      const items = r.data.items.filter((i) => i.stage === stage)
      return [
        `### ${t.format.stages[stage]}`, '',
        ...(items.length
          ? items.map((i) => `- **${i.theme}**: ${i.description} (${t.report.keyPlayers(fmtList(i.keyPlayers, language))}) ${refs('trends', i.sourceIds)}`)
          : [`- ${t.insight.noItems}`]),
        '',
      ]
    })
  })

  section('7', 'supplyChain', (r) => r.id !== 'supplyChain' ? [] : [
    t.report.scoreNote, '',
    table(
      t.report.supplyHead,
      r.data.risks.map((k) => [
        k.item, k.risk, fmtList(k.dependentCountries, language), String(clampScore(k.likelihood)),
        String(clampScore(k.impact)), String(riskScore(k.likelihood, k.impact)),
        k.mitigation, refs('supplyChain', k.sourceIds),
      ]),
    ),
  ])

  section('8', 'applications', (r) => r.id !== 'applications' ? [] : [table(
    t.report.applicationHead,
    r.data.fields.map((f) => [
      f.name, fmtPct(f.growthPct, language), fmtText(f.period, language), fmtList(f.drivers, language), fmtList(f.barriers, language), refs('applications', f.sourceIds),
    ]),
  )])

  out.push(`## 9. ${t.report.insightChapter}`, '')
  if (insights) {
    const ev = (ids: SectionId[]) => (ids.length ? ids.map((i) => t.sections[i]).join(', ') : t.insight.noEvidence)
    const d = insights.data
    out.push(`### ${t.insight.opportunities}`, '', ...d.opportunities.map((o) => `- **${o.title}**: ${o.detail} (${t.report.evidenceInline(ev(o.evidence))})`), '')
    out.push(`### ${t.insight.risks}`, '', ...d.risks.map((o) => `- **${o.title}**: ${o.detail} (${t.report.evidenceInline(ev(o.evidence))})`), '')
    out.push(`### ${t.insight.recommendations}`, '', table(
      t.report.recommendationHead,
      d.recommendations.map((c) => [t.insight.horizons[c.horizon], c.title, c.why, c.nextStep, ev(c.evidence)]),
    ), '')
  } else {
    out.push(`_${t.report.insightMissing}_`, '')
  }

  out.push(`## 10. ${t.report.checksChapter}`, '')
  const checks: string[] = []
  for (const id of SECTION_IDS) {
    const r = results[id]
    if (!r) {
      checks.push(`- ${t.sections[id]}: ${input.sections.includes(id) ? t.report.checkFailed : t.report.checkUnselected}`)
      continue
    }
    for (const [i, row] of rowsOf(r).entries()) {
      const reasons: string[] = []
      if (evidenceLevel(row.sourceIds, r.sources) === 'none') reasons.push(t.format.evidence.none)
      if (r.id === 'ksic' || r.id === 'ipc') {
        const { status } = codeStatus(r, row.label)
        if (status !== 'verified') reasons.push(t.report.codeStatus(t.format.codeStatus[status]))
      }
      if (r.id === 'market') {
        const e = r.data.estimates[i]
        const { calculated, mismatch } = cagrCheck(e)
        if (mismatch) reasons.push(t.report.cagrMismatch(t.format.cagrMismatch, fmtPct(e.publishedCagrPct, language), fmtPct(calculated, language)))
      }
      if (reasons.length) checks.push(`- ${t.sections[id]} · ${row.label}: ${reasons.join(', ')}`)
    }
  }
  for (const gap of insights?.data.dataGaps ?? []) checks.push(`- ${t.report.dataGap(gap)}`)
  out.push(...(checks.length ? checks : [`- ${t.report.none}`]), '')

  out.push(`## 11. ${t.report.sourcesChapter}`, '')
  out.push(...(sources.length ? sources.map((s) => `${s.n}. [${mdLinkText(s.title) || s.url}](${mdUrl(s.url)})`) : [`- ${t.report.noSources}`]), '')

  return out.join('\n')
}
