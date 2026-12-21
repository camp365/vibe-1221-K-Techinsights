import { useEffect, useRef } from 'react'
import { SECTION_LABELS, type SectionId } from '../../shared/schema.ts'
import { SectionView } from '../components/sections/SectionView.tsx'
import { StatusTag } from '../components/StatusTag.tsx'
import type { Analysis, SectionState } from '../hooks/useAnalysis.ts'
import { fmtElapsed, useNow } from '../hooks/useNow.ts'

type Props = {
  analysis: Analysis
  active: SectionId
  onSelect: (id: SectionId) => void
  onRetry: (id: SectionId) => void
  onStop: () => void
  onClear: () => void
  onOpenInsights: () => void
}

const elapsed = (s: SectionState | undefined, now: number) =>
  s?.startedAt ? fmtElapsed((s.status === 'running' ? now : s.finishedAt ?? now) - s.startedAt) : null

export function ResultScreen({ analysis, active, onSelect, onRetry, onStop, onClear, onOpenInsights }: Props) {
  const ids = analysis.input.sections
  const states = ids.map((id) => analysis.sections[id])
  const busy = states.some((s) => s?.status === 'running' || s?.status === 'queued')
  const now = useNow(busy)
  const doneCount = states.filter((s) => s?.status === 'done').length
  const errorCount = states.filter((s) => s?.status === 'error').length
  const current = analysis.sections[active]
  const insight = analysis.insights
  const navRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    navRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold break-words">{analysis.input.topic}</h1>
          <p className="text-sm text-muted tabular-nums" aria-live="polite">
            대상 지역 {analysis.input.region} · 완료 {doneCount} / {ids.length}
            {errorCount > 0 && ` · 실패 ${errorCount}`}
            {busy && ' · 조사 진행 중'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {busy && <button type="button" className="btn-warn" onClick={onStop}>분석 중지</button>}
          <button
            type="button" className="btn-secondary"
            onClick={() => { if (window.confirm('저장된 분석 결과를 지울까요?')) onClear() }}
          >
            결과 지우기
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-white px-4 py-3 text-sm" aria-live="polite">
        {insight.status === 'done' && (
          <>
            <span>종합 인사이트가 준비되었습니다.</span>
            <button type="button" className="btn-primary min-h-9" onClick={onOpenInsights}>인사이트 보기 →</button>
          </>
        )}
        {insight.status === 'running' && <span>모든 항목 조사가 끝나 종합 인사이트를 만드는 중입니다…</span>}
        {insight.status === 'error' && (
          <>
            <span className="text-warn">인사이트 생성 실패: {insight.error}</span>
            <button type="button" className="btn-secondary min-h-9" onClick={onOpenInsights}>인사이트 화면에서 다시 시도</button>
          </>
        )}
        {insight.status === 'idle' && (
          <>
            <span className="text-muted">
              {busy ? '선택한 항목의 조사가 모두 끝나면 종합 인사이트를 자동으로 만듭니다.'
                : doneCount === 0 ? '성공한 항목이 없어 인사이트를 만들 수 없습니다.'
                  : analysis.stopped ? '분석을 중지했습니다. 실패한 항목을 모두 다시 시도하면 인사이트를 자동으로 만들고, 지금 결과로 직접 만들 수도 있습니다.'
                    : '인사이트를 준비하고 있습니다.'}
            </span>
            {!busy && doneCount > 0 && analysis.stopped && (
              <button type="button" className="btn-secondary min-h-9" onClick={onOpenInsights}>인사이트 화면으로</button>
            )}
          </>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="조사 항목 목록" className="min-w-0">
          <ul ref={navRef} className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {ids.map((id) => {
              const s = analysis.sections[id]
              const selected = id === active
              return (
                <li key={id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    onClick={() => onSelect(id)}
                    aria-current={selected ? 'true' : undefined}
                    className={[
                      'flex w-full min-w-40 flex-col gap-1 rounded-md border px-3 py-2 text-left lg:min-w-0',
                      selected ? 'border-accent bg-accent-soft' : 'border-line bg-white hover:border-accent',
                    ].join(' ')}
                  >
                    <span className="text-sm font-medium">{SECTION_LABELS[id]}</span>
                    <span className="flex items-center gap-2">
                      {s && <StatusTag status={s.status} />}
                      <span className="text-xs text-muted tabular-nums">{elapsed(s, now)}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <section aria-labelledby="section-title" className="card min-w-0" aria-busy={current?.status === 'running'}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 id="section-title" className="text-xl font-bold">{SECTION_LABELS[active]}</h2>
            {current && <StatusTag status={current.status} />}
            {current?.result?.isMock && <span className="text-xs font-medium text-warn">샘플 데이터</span>}
          </div>

          {current?.status === 'done' && current.result && <SectionView result={current.result} />}
          {current?.status === 'running' && (
            <p className="text-muted tabular-nums">웹에서 자료를 조사하고 있습니다… (경과 {elapsed(current, now)})</p>
          )}
          {current?.status === 'queued' && <p className="text-muted">차례를 기다리고 있습니다. 최대 3개 항목을 동시에 조사합니다.</p>}
          {current?.status === 'error' && (
            <div className="space-y-3">
              <p className="font-medium text-warn">실패: {current.error}</p>
              <button type="button" className="btn-primary" onClick={() => onRetry(active)}>이 항목 다시 시도</button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
