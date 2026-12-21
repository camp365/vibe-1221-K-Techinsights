import {
  CODE_STATUS_LABELS, IPC_LOOKUP_URL, KSIC_LOOKUP_URL, MOCK_NOTICE, TREND_STAGES,
  clampScore, codeStatus, fmtList, fmtNum, fmtPct, fmtPrice, fmtText, fmtYear, riskScore, rowsOf, safeUrl,
} from './format.ts'
import {
  SECTION_IDS, SECTION_LABELS,
  type AnalysisInput, type InsightsResult, type SectionDataMap, type SectionId, type SectionResult,
} from './schema.ts'
import { CAGR_MISMATCH_LABEL, CAGR_TOLERANCE_PP, EVIDENCE_LABELS, cagrCheck, evidenceLevel } from './verify.ts'

export type ReportInput = {
  input: AnalysisInput
  results: Partial<Record<SectionId, SectionResult>>
  insights: InsightsResult | null
  createdAt: string
}

type GlobalSource = { n: number; url: string; title: string }

const CHAPTER_TITLES: Partial<Record<SectionId, string>> = {
  products: '가격대 및 제품 스펙 비교',
}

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

function cagrText(e: SectionDataMap['market']['estimates'][number]) {
  const { calculated, mismatch } = cagrCheck(e)
  if (calculated == null) return '계산 불가'
  return mismatch ? `${fmtPct(calculated)} (${CAGR_MISMATCH_LABEL})` : fmtPct(calculated)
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

export function reportFileName(topic: string, date = new Date()) {
  const name = topic
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[.\s]+$/, '')
  return `rnd-report_${name || 'untitled'}_${ymd(date)}.md`
}

export function buildReport({ input, results, insights, createdAt }: ReportInput): string {
  const { list: sources, local } = collectSources(results)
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
    const badge = EVIDENCE_LABELS[evidenceLevel(ids, results[id]?.sources ?? [])]
    return out.length ? `${badge} ${out.join(' ')}` : badge
  }

  const all = Object.values(results)
  const isMock = all.some((r) => r?.isMock) || Boolean(insights?.isMock)
  const models = [...new Set([...all.map((r) => r!.model), ...(insights ? [insights.model] : [])])]
  const modelText = isMock ? '샘플 데이터 (모델 호출 없음)' : models.join(', ') || '없음'

  const out: string[] = []
  if (isMock) out.push(`**${MOCK_NOTICE}**`, '')
  out.push(
    `# ${input.topic} R&D 기술 리서치 보고서`,
    '',
    `작성일: ${ymd(new Date(createdAt), '-')} · 대상 지역: ${input.region} · 사용 모델: ${modelText} · 출처 수: ${sources.length}개`,
    '',
  )

  const notIncluded = (id: SectionId) =>
    input.sections.includes(id) ? '_이 항목은 조사에 실패해 결과가 없습니다._' : '_이 항목은 조사 대상으로 선택하지 않았습니다._'

  out.push('## 1. 핵심 요약', '')
  if (insights) {
    out.push(`**${insights.data.headline}**`, '', insights.data.summary, '')
  } else {
    out.push('_종합 인사이트가 아직 생성되지 않았습니다._', '')
  }

  const section = (no: string, id: SectionId, body: (r: SectionResult) => string[]) => {
    out.push(`## ${no}. ${CHAPTER_TITLES[id] ?? SECTION_LABELS[id]}`, '')
    const r = results[id]
    if (!r) {
      out.push(notIncluded(id), '')
      return
    }
    out.push(r.data.summary, '', ...body(r), '')
  }

  section('2', 'market', (r) => r.id !== 'market' ? [] : [table(
    ['조사기관', '시장 정의 범위', '기준연도', '기준값 (십억 USD)', '예측연도', '예측값 (십억 USD)', '발표 CAGR', '계산 CAGR', '출처'],
    r.data.estimates.map((e) => [
      e.publisher, e.scope, fmtYear(e.baseYear), fmtNum(e.baseValueUsdB), fmtYear(e.forecastYear),
      fmtNum(e.forecastValueUsdB), fmtPct(e.publishedCagrPct), cagrText(e), refs('market', e.sourceIds),
    ]),
  ), '', `계산 CAGR은 기준값과 예측값으로 코드가 계산한 값입니다. 발표 CAGR과 ${CAGR_TOLERANCE_PP}%p 이상 차이 나면 "${CAGR_MISMATCH_LABEL}"로 표시합니다.`])

  section('3', 'competitors', (r) => r.id !== 'competitors' ? [] : [table(
    ['기업', '국가', '위치', '주요 제품', '강점', '약점', '최근 동향', '출처'],
    r.data.companies.map((c) => [
      c.name, fmtText(c.country), fmtText(c.position), fmtList(c.keyProducts), fmtList(c.strengths),
      fmtList(c.weaknesses), fmtText(c.recentMove), refs('competitors', c.sourceIds),
    ]),
  )])

  section('4', 'products', (r) => {
    if (r.id !== 'products') return []
    const items = r.data.items
    const specValue = (i: (typeof items)[number], key: string) => fmtText(i.specs.find((s) => s.key === key)?.value)
    return [table(
      ['항목', ...items.map((i) => i.name)],
      [
        ['제조사', ...items.map((i) => i.maker)],
        ['가격 (원래 통화)', ...items.map((i) => fmtPrice(i.priceMin, i.priceMax, i.currency))],
        ['가격 비고', ...items.map((i) => fmtText(i.priceNote))],
        ...r.data.specKeys.map((k) => [k, ...items.map((i) => specValue(i, k))]),
        ['출처', ...items.map((i) => refs('products', i.sourceIds))],
      ],
    )]
  })

  out.push('## 5. 분류 코드 (KSIC, IPC)', '')
  for (const [no, id, url] of [['5.1', 'ksic', KSIC_LOOKUP_URL], ['5.2', 'ipc', IPC_LOOKUP_URL]] as const) {
    out.push(`### ${no} ${SECTION_LABELS[id]}`, '')
    const r = results[id]
    if (!r || (r.id !== 'ksic' && r.id !== 'ipc')) {
      out.push(notIncluded(id), '')
      continue
    }
    const rows = r.id === 'ksic'
      ? r.data.codes.map((c) => {
          const chk = codeStatus(r, c.code)
          return [c.code, chk.officialName ?? c.name, c.reason, CODE_STATUS_LABELS[chk.status], refs(id, c.sourceIds)]
        })
      : r.data.codes.map((c) => [c.code, c.title, c.reason, CODE_STATUS_LABELS[codeStatus(r, c.code).status], refs(id, c.sourceIds)])
    out.push(
      r.data.summary, '',
      table(['코드', id === 'ksic' ? '항목명' : '내용', '선정 이유', '검증 상태', '출처'], rows), '',
      `확인 링크: [${id === 'ksic' ? '통계분류포털' : 'WIPO IPC Publication'}](${url})`, '',
    )
  }

  section('6', 'trends', (r) => {
    if (r.id !== 'trends') return []
    return TREND_STAGES.flatMap((stage) => {
      const items = r.data.items.filter((i) => i.stage === stage)
      return [
        `### ${stage}`, '',
        ...(items.length
          ? items.map((i) => `- **${i.theme}**: ${i.description} (주요 주체: ${fmtList(i.keyPlayers)}) ${refs('trends', i.sourceIds)}`)
          : ['- 해당 항목 없음']),
        '',
      ]
    })
  })

  section('7', 'supplyChain', (r) => r.id !== 'supplyChain' ? [] : [
    '점수는 AI 평가 점수(가능성 × 영향, 각 1~5)입니다.', '',
    table(
      ['부품·소재·공정', '위험', '의존 국가', '가능성', '영향', 'AI 평가 점수', '대응 방안', '출처'],
      r.data.risks.map((k) => [
        k.item, k.risk, fmtList(k.dependentCountries), String(clampScore(k.likelihood)),
        String(clampScore(k.impact)), String(riskScore(k.likelihood, k.impact)),
        k.mitigation, refs('supplyChain', k.sourceIds),
      ]),
    ),
  ])

  section('8', 'applications', (r) => r.id !== 'applications' ? [] : [table(
    ['적용 분야', '연평균 성장률', '기간', '성장 요인', '도입 장벽', '출처'],
    r.data.fields.map((f) => [
      f.name, fmtPct(f.growthPct), fmtText(f.period), fmtList(f.drivers), fmtList(f.barriers), refs('applications', f.sourceIds),
    ]),
  )])

  out.push('## 9. 종합 인사이트와 추천 과제', '')
  if (insights) {
    const ev = (ids: SectionId[]) => (ids.length ? ids.map((i) => SECTION_LABELS[i]).join(', ') : '근거 항목 없음')
    const d = insights.data
    out.push('### 기회', '', ...d.opportunities.map((o) => `- **${o.title}**: ${o.detail} (근거: ${ev(o.evidence)})`), '')
    out.push('### 위험', '', ...d.risks.map((o) => `- **${o.title}**: ${o.detail} (근거: ${ev(o.evidence)})`), '')
    out.push('### R&D 추천 과제', '', table(
      ['기간', '과제', '이유', '다음 행동', '근거 항목'],
      d.recommendations.map((c) => [c.horizon, c.title, c.why, c.nextStep, ev(c.evidence)]),
    ), '')
  } else {
    out.push('_종합 인사이트가 아직 생성되지 않았습니다._', '')
  }

  out.push('## 10. 확인이 필요한 항목', '')
  const checks: string[] = []
  for (const id of SECTION_IDS) {
    const r = results[id]
    if (!r) {
      checks.push(`- ${SECTION_LABELS[id]}: ${input.sections.includes(id) ? '조사 실패' : '선택하지 않은 항목'}`)
      continue
    }
    for (const [i, row] of rowsOf(r).entries()) {
      const reasons: string[] = []
      if (evidenceLevel(row.sourceIds, r.sources) === 'none') reasons.push(EVIDENCE_LABELS.none)
      if (r.id === 'ksic' || r.id === 'ipc') {
        const { status } = codeStatus(r, row.label)
        if (status !== 'verified') reasons.push(`코드 ${CODE_STATUS_LABELS[status]}`)
      }
      if (r.id === 'market') {
        const e = r.data.estimates[i]
        const { calculated, mismatch } = cagrCheck(e)
        if (mismatch) reasons.push(`CAGR ${CAGR_MISMATCH_LABEL} (발표 ${fmtPct(e.publishedCagrPct)}, 계산 ${fmtPct(calculated)})`)
      }
      if (reasons.length) checks.push(`- ${SECTION_LABELS[id]} · ${row.label}: ${reasons.join(', ')}`)
    }
  }
  for (const gap of insights?.data.dataGaps ?? []) checks.push(`- 데이터 공백: ${gap}`)
  out.push(...(checks.length ? checks : ['- 없음']), '')

  out.push('## 11. 출처', '')
  out.push(...(sources.length ? sources.map((s) => `${s.n}. [${mdLinkText(s.title) || s.url}](${mdUrl(s.url)})`) : ['- 출처 없음']), '')

  return out.join('\n')
}
