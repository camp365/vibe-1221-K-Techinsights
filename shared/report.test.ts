import { describe, expect, it } from 'vitest'
import { mockInsights, mockSection } from '../server/mocks/index.ts'
import { MOCK_NOTICE } from './format.ts'
import { buildInsightMarkdown, buildReport, escapeCell, mdUrl, reportFileName, type ReportInput } from './report.ts'
import { SECTION_IDS, type AnalysisInput, type SectionId, type SectionResult } from './schema.ts'

const input: AnalysisInput = {
  topic: '산업용 AIoT 진동 센서', description: '', applicationField: '', competitors: '', region: '글로벌', language: 'ko', sections: [...SECTION_IDS],
}

const allResults = () =>
  Object.fromEntries(SECTION_IDS.map((id) => [id, mockSection(id)])) as Partial<Record<SectionId, SectionResult>>

const base = (over: Partial<ReportInput> = {}): ReportInput => ({
  input, results: allResults(), insights: mockInsights(), createdAt: '2026-12-21T10:00:00.000Z', ...over,
})

describe('buildReport', () => {
  it('puts the sample notice on the first line in mock mode', () => {
    expect(buildReport(base()).split('\n')[0]).toBe(`**${MOCK_NOTICE}**`)
  })

  it('contains all 11 chapters in order', () => {
    const md = buildReport(base())
    const titles = ['1. 핵심 요약', '2. 글로벌 시장 규모', '3. 경쟁사 분석', '4. 가격대 및 제품 스펙 비교', '5. 분류 코드 (KSIC, IPC)',
      '6. R&D 트렌드', '7. 공급망 리스크', '8. 적용 분야별 성장성', '9. 종합 인사이트와 추천 과제', '10. 확인이 필요한 항목', '11. 출처']
    const positions = titles.map((t) => md.indexOf(`## ${t}`))
    expect(positions.every((p) => p >= 0)).toBe(true)
    expect([...positions].sort((a, b) => a - b)).toEqual(positions)
  })

  it('merges identical URLs into one global source number', () => {
    const md = buildReport(base())
    const sourceSection = md.slice(md.indexOf('## 11. 출처'))
    const listed = sourceSection.match(/^\d+\. \[/gm) ?? []
    const urls = new Set(SECTION_IDS.flatMap((id) => mockSection(id).sources.map((s) => s.url)))
    expect(listed.length).toBe(urls.size)
    expect(md).toContain(`출처 수: ${urls.size}개`)
  })

  it('links every body reference [n] to entry n of the source list with the same URL', () => {
    const md = buildReport(base())
    const cut = md.indexOf('## 11. 출처')
    const body = md.slice(0, cut)
    const list = new Map(
      [...md.slice(cut).matchAll(/^(\d+)\. \[[^\]]*\]\((\S+)\)$/gm)].map((m) => [Number(m[1]), m[2]]),
    )
    const refs = [...body.matchAll(/\[\[(\d+)\]\]\((\S+?)\)/g)].map((m) => [Number(m[1]), m[2]] as const)
    expect(refs.length).toBeGreaterThan(0)
    for (const [n, url] of refs) expect(list.get(n)).toBe(url)
    expect([...list.keys()]).toEqual(list.size ? Array.from({ length: list.size }, (_, i) => i + 1) : [])

    const perSection = SECTION_IDS.flatMap((id) => mockSection(id).sources.map((s) => s.url))
    for (const url of perSection) expect([...list.values()]).toContain(url)
  })

  it('keeps links intact when URLs contain parentheses, spaces or pipes', () => {
    const market: SectionResult = {
      id: 'market', model: 'm', generatedAt: '', isMock: false,
      sources: [{ id: 'S1', url: 'https://en.wikipedia.org/wiki/Sensor_(device)?q=a|b', title: 'Sensor [wiki]\nPage' }],
      data: {
        summary: '',
        estimates: [{ publisher: 'P', scope: '', baseYear: null, baseValueUsdB: null, forecastYear: null, forecastValueUsdB: null, publishedCagrPct: null, sourceIds: ['S1'] }],
      },
    }
    const md = buildReport(base({ results: { market }, insights: null, input: { ...input, sections: ['market'] } }))
    const encoded = 'https://en.wikipedia.org/wiki/Sensor_%28device%29?q=a%7Cb'
    expect(md).toContain(`[[1]](${encoded})`)
    expect(md).toContain(`1. [Sensor wiki Page](${encoded})`)
    expect(mdUrl('https://a.com/x y')).toBe('https://a.com/x%20y')
  })

  it('writes the creation date in local time, matching the file name', () => {
    const createdAt = new Date(2026, 11, 21, 0, 30).toISOString()
    expect(buildReport(base({ createdAt }))).toContain('작성일: 2026-12-21 ·')
  })

  it('marks failed and unselected sections', () => {
    const results = allResults()
    delete results.market
    delete results.ipc
    const md = buildReport(base({ results, input: { ...input, sections: SECTION_IDS.filter((s) => s !== 'ipc') } }))
    expect(md).toContain('- 글로벌 시장 규모: 조사 실패')
    expect(md).toContain('- 특허 국제분류: 선택하지 않은 항목')
  })

  it('shows null values as "공개 정보 없음"', () => {
    expect(buildReport(base())).toContain('공개 정보 없음')
  })

  it('shows evidence badges, calculated CAGR and lists the mismatch in chapter 10', () => {
    const market: SectionResult = {
      id: 'market', model: 'm', generatedAt: '', isMock: false,
      sources: [{ id: 'S1', url: 'https://a.com/1', title: 'A' }, { id: 'S2', url: 'https://b.com/2', title: 'B' }],
      data: {
        summary: '요약',
        estimates: [
          { publisher: 'Gap Inc', scope: '', baseYear: 2024, baseValueUsdB: 0.833, forecastYear: 2032, forecastValueUsdB: 1.335, publishedCagrPct: 7.1, sourceIds: ['S1', 'S2'] },
          { publisher: 'No Source', scope: '', baseYear: null, baseValueUsdB: null, forecastYear: null, forecastValueUsdB: null, publishedCagrPct: null, sourceIds: [] },
        ],
      },
    }
    const md = buildReport(base({ results: { market }, insights: null, input: { ...input, sections: ['market'] } }))
    expect(md).toContain('| 7.1% | 6.1% (발표값과 계산값 차이) | 출처 2곳 이상 [[1]](https://a.com/1) [[2]](https://b.com/2) |')
    expect(md).toContain('| 계산 불가 | 근거 없음 · 확인 필요 |')
    expect(md).toContain('- 글로벌 시장 규모 · Gap Inc: CAGR 발표값과 계산값 차이 (발표 7.1%, 계산 6.1%)')
    expect(md).toContain('- 글로벌 시장 규모 · No Source: 근거 없음 · 확인 필요')
  })
})

describe('buildInsightMarkdown', () => {
  const insights = mockInsights().data

  it('contains only the insight screen content', () => {
    const md = buildInsightMarkdown({ topic: input.topic, insights, failed: [], isMock: false })
    expect(md).toContain(`# ${input.topic} 종합 인사이트`)
    expect(md).toContain(`**${insights.headline}**`)
    expect(md).toContain(insights.summary)
    const headings = [...md.matchAll(/^## (.+)$/gm)].map((m) => m[1])
    expect(headings).toEqual(['핵심 결론', '기회', '위험', 'R&D 추천 과제', '데이터 공백'])
    for (const o of [...insights.opportunities, ...insights.risks]) expect(md).toContain(o.title)
    for (const r of insights.recommendations) {
      expect(md).toContain(r.title)
      expect(md).toContain(`다음 행동: ${r.nextStep}`)
    }
    expect(md).not.toContain('## 11. 출처')
    expect(md).not.toContain('R&D 기술 리서치 보고서')
  })

  it('lists failed sections as data gaps and shows the sample notice', () => {
    const md = buildInsightMarkdown({ topic: input.topic, insights: { ...insights, dataGaps: [] }, failed: ['ipc'], isMock: true })
    expect(md.split('\n')[0]).toBe(`**${MOCK_NOTICE}**`)
    expect(md).toContain('- 조사 실패: 특허 국제분류')
  })
})

describe('helpers', () => {
  it('escapes pipes and newlines in table cells', () => {
    expect(escapeCell('a|b\nc')).toBe('a\\|b c')
  })

  it('builds a safe file name', () => {
    expect(reportFileName('AI/IoT: 센서 <v2>?', new Date(2026, 11, 21))).toBe('rnd-report_AIIoT_센서_v2_20261221.md')
  })
})
