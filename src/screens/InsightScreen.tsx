import { SECTION_LABELS, type Insights, type SectionId } from '../../shared/schema.ts'
import type { Analysis } from '../hooks/useAnalysis.ts'

type Props = {
  analysis: Analysis
  onJump: (id: SectionId) => void
  onGenerate: () => void
  onDownload: () => void
  onOpenReport: () => void
}

const HORIZONS = ['단기', '중기', '장기'] as const

function Evidence({ ids, onJump }: { ids: SectionId[]; onJump: (id: SectionId) => void }) {
  if (ids.length === 0) return <span className="text-xs text-warn">근거 항목 없음</span>
  return (
    <span className="flex flex-wrap items-center gap-1 text-xs">
      <span className="text-muted">근거:</span>
      {ids.map((id) => (
        <button
          key={id} type="button" onClick={() => onJump(id)}
          className="rounded border border-accent/40 px-1.5 py-0.5 text-accent hover:bg-accent-soft"
          aria-label={`근거 항목 ${SECTION_LABELS[id]} 보기`}
        >
          {SECTION_LABELS[id]}
        </button>
      ))}
    </span>
  )
}

function InsightList({ title, items, onJump, tone }: {
  title: string; items: Insights['opportunities']; onJump: (id: SectionId) => void; tone: 'accent' | 'warn'
}) {
  return (
    <section className="card min-w-0">
      <h2 className={`mb-3 text-lg font-bold ${tone === 'warn' ? 'text-warn' : 'text-accent'}`}>{title}</h2>
      <ul className="space-y-4">
        {items.map((o, i) => (
          <li key={i}>
            <div className="font-semibold">{o.title}</div>
            <p className="text-sm">{o.detail}</p>
            <div className="mt-1"><Evidence ids={o.evidence} onJump={onJump} /></div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function InsightScreen({ analysis, onJump, onGenerate, onDownload, onOpenReport }: Props) {
  const { insights } = analysis
  const failed = analysis.input.sections.filter((id) => analysis.sections[id]?.status === 'error')
  const busy = analysis.input.sections.some((id) => ['queued', 'running'].includes(analysis.sections[id]?.status ?? ''))
  const canGenerate = !busy && analysis.input.sections.some((id) => analysis.sections[id]?.status === 'done')

  if (insights.status !== 'done' || !insights.result) {
    return (
      <div className="card mx-auto max-w-2xl space-y-3" aria-live="polite">
        <h1 className="text-xl font-bold">종합 인사이트</h1>
        {insights.status === 'running' && <p>조사 결과를 종합하고 있습니다…</p>}
        {insights.status === 'error' && <p className="font-medium text-warn">실패: {insights.error}</p>}
        {insights.status === 'idle' && (
          <p className="text-muted">{busy ? '아직 조사 중인 항목이 있습니다. 조사가 끝나면 자동으로 생성됩니다.' : '인사이트가 아직 생성되지 않았습니다.'}</p>
        )}
        {(insights.status === 'error' || insights.status === 'idle') && canGenerate && (
          <button type="button" className="btn-primary" onClick={onGenerate}>
            {insights.status === 'error' ? '다시 시도' : '지금 인사이트 생성'}
          </button>
        )}
      </div>
    )
  }

  const d = insights.result.data
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">종합 인사이트</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={onOpenReport}>리포트 미리보기</button>
          <button type="button" className="btn-primary" onClick={onDownload}>보고서 다운로드(.md)</button>
        </div>
      </div>

      <section className="rounded-lg border-l-4 border-accent bg-white p-5" aria-label="핵심 결론">
        <p className="text-sm font-semibold text-accent">핵심 결론</p>
        <p className="mt-1 text-lg leading-8 font-bold">{d.headline}</p>
        <p className="mt-3 leading-7">{d.summary}</p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <InsightList title="기회" items={d.opportunities} onJump={onJump} tone="accent" />
        <InsightList title="위험" items={d.risks} onJump={onJump} tone="warn" />
      </div>

      <section className="card">
        <h2 className="mb-3 text-lg font-bold">R&D 추천 과제</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {HORIZONS.map((h) => {
            const recs = d.recommendations.filter((r) => r.horizon === h)
            return (
              <div key={h} className="min-w-0">
                <h3 className="mb-2 border-b border-line pb-1 font-semibold">{h}</h3>
                {recs.length === 0 ? <p className="text-sm text-muted">해당 과제 없음</p> : (
                  <ul className="space-y-4">
                    {recs.map((r, i) => (
                      <li key={i} className="text-sm">
                        <div className="font-semibold">{r.title}</div>
                        <p>{r.why}</p>
                        <p className="mt-1"><span className="font-medium text-accent">다음 행동:</span> {r.nextStep}</p>
                        <div className="mt-1"><Evidence ids={r.evidence} onJump={onJump} /></div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <section className="card">
        <h2 className="mb-3 text-lg font-bold">데이터 공백</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {d.dataGaps.map((g, i) => <li key={i}>{g}</li>)}
          {failed.map((id) => <li key={id} className="text-warn">조사 실패: {SECTION_LABELS[id]}</li>)}
          {d.dataGaps.length === 0 && failed.length === 0 && <li className="text-muted">보고된 공백 없음</li>}
        </ul>
      </section>
    </div>
  )
}
