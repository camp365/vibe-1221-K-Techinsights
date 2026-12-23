import { useEffect, useRef } from 'react'
import type { SectionId } from '../../shared/schema.ts'
import { LoadingIcon } from '../components/LoadingIcon.tsx'
import { SectionView } from '../components/sections/SectionView.tsx'
import { StatusTag } from '../components/StatusTag.tsx'
import type { Analysis, SectionState } from '../hooks/useAnalysis.ts'
import { fmtElapsed, useNow } from '../hooks/useNow.ts'
import { localizeError } from '../lib/errors.ts'
import { useLanguage } from '../lib/language.ts'

type Props = {
  analysis: Analysis
  active: SectionId
  onSelect: (id: SectionId) => void
  onRetry: (id: SectionId) => void
  onStop: () => void
  onClear: () => void
  onOpenInsights: () => void
  translation?: TranslationState
}

export type TranslationState = {
  status: 'idle' | 'running' | 'error'
  error?: string
  onRetry: () => void
  byKind?: Partial<Record<SectionId | 'insights', { status: 'idle' | 'running' | 'error'; error?: string }>>
}

// Status of one translated item, so an item can be shown as soon as its own translation is ready.
export function itemTranslation(translation: TranslationState | undefined, kind: SectionId | 'insights'): TranslationState | undefined {
  if (!translation) return undefined
  const item = translation.byKind?.[kind]
  if (!item) return { status: 'idle', onRetry: translation.onRetry }
  return { status: item.status, error: item.error, onRetry: translation.onRetry }
}

export function TranslationNotice({ translation }: { translation?: TranslationState }) {
  const { t } = useLanguage()
  if (!translation || translation.status === 'idle') return null
  if (translation.status === 'running') {
    return (
      <p className="flex items-center gap-2 rounded-md border border-line bg-surface px-4 py-3 text-sm text-muted" aria-live="polite">
        <LoadingIcon />
        <span>{t.translation.running}</span>
      </p>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-warn/40 bg-warn-soft px-4 py-3 text-sm" role="alert">
      <span className="font-medium text-warn">{t.translation.failed(localizeError(translation.error, t))}</span>
      <button type="button" className="btn-secondary min-h-9" onClick={translation.onRetry}>{t.translation.retry}</button>
    </div>
  )
}

const elapsed = (s: SectionState | undefined, now: number, t: Parameters<typeof fmtElapsed>[1]) =>
  s?.startedAt ? fmtElapsed((s.status === 'running' ? now : s.finishedAt ?? now) - s.startedAt, t) : null

export function ResultScreen({ analysis, active, onSelect, onRetry, onStop, onClear, onOpenInsights, translation }: Props) {
  const { t } = useLanguage()
  const ids = analysis.input.sections
  const states = ids.map((id) => analysis.sections[id])
  const busy = states.some((s) => s?.status === 'running' || s?.status === 'queued')
  const now = useNow(busy)
  const doneCount = states.filter((s) => s?.status === 'done').length
  const errorCount = states.filter((s) => s?.status === 'error').length
  const current = analysis.sections[active]
  const currentTranslation = itemTranslation(translation, active)
  const insight = analysis.insights
  const navRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (navRef.current?.closest('[data-language-pane-hidden]')) return
    navRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold break-words">{analysis.input.topic}</h1>
          <p className="text-sm text-muted tabular-nums" aria-live="polite">
            {t.result.region(t.regions[analysis.input.region])} · {t.result.completed(doneCount, ids.length)}
            {errorCount > 0 && ` · ${t.result.failed(errorCount)}`}
            {busy && ` · ${t.result.inProgress}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {busy && <button type="button" className="btn-warn" onClick={onStop}>{t.result.stop}</button>}
          <button
            type="button" className="btn-secondary"
            onClick={() => { if (window.confirm(t.result.clearConfirm)) onClear() }}
          >
            {t.result.clear}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-surface px-4 py-3 text-sm" aria-live="polite">
        {insight.status === 'done' && (
          <>
            <span>{t.result.insightReady}</span>
            <button type="button" className="btn-primary min-h-9" onClick={onOpenInsights}>{t.result.viewInsight}</button>
          </>
        )}
        {insight.status === 'running' && <span>{t.result.insightRunning}</span>}
        {insight.status === 'error' && (
          <>
            <span className="text-warn">{t.result.insightFailed(localizeError(insight.error, t))}</span>
            <button type="button" className="btn-secondary min-h-9" onClick={onOpenInsights}>{t.result.retryOnInsight}</button>
          </>
        )}
        {insight.status === 'idle' && (
          <>
            <span className="text-muted">
              {busy ? t.result.insightAuto
                : doneCount === 0 ? t.result.insightNoSuccess
                  : analysis.stopped ? t.result.insightStopped
                    : t.result.insightPreparing}
            </span>
            {!busy && doneCount > 0 && analysis.stopped && (
              <button type="button" className="btn-secondary min-h-9" onClick={onOpenInsights}>{t.result.goInsight}</button>
            )}
          </>
        )}
      </div>

      <TranslationNotice translation={currentTranslation} />

      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label={t.result.sectionList} className="min-w-0">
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
                      selected ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-accent',
                    ].join(' ')}
                  >
                    <span className="text-sm font-medium">{t.sections[id]}</span>
                    <span className="flex items-center gap-2">
                      {s && <StatusTag status={s.status} />}
                      <span className="text-xs text-muted tabular-nums">{elapsed(s, now, t)}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <section aria-labelledby="section-title" className="card min-w-0" aria-busy={current?.status === 'running' || currentTranslation?.status === 'running'}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 id="section-title" className="text-xl font-bold">{t.sections[active]}</h2>
            {current && <StatusTag status={current.status} />}
            {current?.result?.isMock && <span className="text-xs font-medium text-warn">{t.result.sample}</span>}
          </div>

          {current?.status === 'done' && current.result && currentTranslation?.status !== 'running' && currentTranslation?.status !== 'error' && (
            <SectionView result={current.result} />
          )}
          {current?.status === 'done' && current.result && currentTranslation?.status === 'running' && (
            <p className="text-muted">{t.translation.running}</p>
          )}
          {current?.status === 'running' && (
            <p className="text-muted tabular-nums">{t.result.researching(elapsed(current, now, t) ?? '')}</p>
          )}
          {current?.status === 'queued' && <p className="text-muted">{t.result.queued}</p>}
          {current?.status === 'error' && (
            <div className="space-y-3">
              <p className="font-medium text-warn">{t.result.failure(localizeError(current.error, t))}</p>
              <button type="button" className="btn-primary" onClick={() => onRetry(active)}>{t.result.retrySection}</button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
