import type { Insights, SectionId } from '../../shared/schema.ts'
import { buildInsightMarkdown } from '../../shared/report.ts'
import { CopyButton } from '../components/CopyButton.tsx'
import type { Analysis } from '../hooks/useAnalysis.ts'
import { localizeError } from '../lib/errors.ts'
import { useLanguage } from '../lib/language.ts'
import { TranslationNotice, itemTranslation, type TranslationState } from './ResultScreen.tsx'

type Props = {
  analysis: Analysis
  onJump: (id: SectionId) => void
  onGenerate: () => void
  onOpenReport: () => void
  translation?: TranslationState
}

const HORIZONS = ['단기', '중기', '장기'] as const

function Evidence({ ids, onJump }: { ids: SectionId[]; onJump: (id: SectionId) => void }) {
  const { t } = useLanguage()
  if (ids.length === 0) return <span className="text-xs text-warn">{t.insight.noEvidence}</span>
  return (
    <span className="flex flex-wrap items-center gap-1 text-xs">
      <span className="text-muted">{t.insight.evidence}</span>
      {ids.map((id) => (
        <button
          key={id} type="button" onClick={() => onJump(id)}
          className="rounded border border-accent/40 px-1.5 py-0.5 text-accent hover:bg-accent-soft"
          aria-label={t.insight.evidenceLabel(t.sections[id])}
        >
          {t.sections[id]}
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

export function InsightScreen({ analysis, onJump, onGenerate, onOpenReport, translation }: Props) {
  const { language, t } = useLanguage()
  const { insights } = analysis
  const failed = analysis.input.sections.filter((id) => analysis.sections[id]?.status === 'error')
  const busy = analysis.input.sections.some((id) => ['queued', 'running'].includes(analysis.sections[id]?.status ?? ''))
  const canGenerate = !busy && analysis.input.sections.some((id) => analysis.sections[id]?.status === 'done')
  const insightTranslation = itemTranslation(translation, 'insights')
  const translating = insightTranslation?.status === 'running' || insightTranslation?.status === 'error'

  if (insights.status !== 'done' || !insights.result) {
    return (
      <div className="card mx-auto max-w-2xl space-y-3" aria-live="polite">
        <h1 className="text-xl font-bold">{t.insight.title}</h1>
        {insights.status === 'running' && <p>{t.insight.running}</p>}
        {insights.status === 'error' && <p className="font-medium text-warn">{t.insight.failure(localizeError(insights.error, t))}</p>}
        {insights.status === 'idle' && (
          <p className="text-muted">{busy ? t.insight.waiting : t.insight.notCreated}</p>
        )}
        {(insights.status === 'error' || insights.status === 'idle') && canGenerate && (
          <button type="button" className="btn-primary" onClick={onGenerate}>
            {insights.status === 'error' ? t.insight.retry : t.insight.generate}
          </button>
        )}
      </div>
    )
  }

  const d = insights.result.data
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.insight.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          {!translating && (
            <CopyButton
              text={buildInsightMarkdown({
                topic: analysis.input.topic,
                insights: d,
                failed,
                isMock: insights.result.isMock || Object.values(analysis.sections).some((s) => s?.result?.isMock),
                language,
              })}
              label={t.insight.copy}
            />
          )}
          <button type="button" className="btn-primary" onClick={onOpenReport}>{t.insight.viewReport}</button>
        </div>
      </div>

      <TranslationNotice translation={insightTranslation} />

      {!translating && (
        <>
          <section className="rounded-lg border-l-4 border-accent bg-surface p-5" aria-label={t.insight.headline}>
            <p className="text-sm font-semibold text-accent">{t.insight.headline}</p>
            <p className="mt-1 text-lg leading-8 font-bold">{d.headline}</p>
            <p className="mt-3 leading-7">{d.summary}</p>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <InsightList title={t.insight.opportunities} items={d.opportunities} onJump={onJump} tone="accent" />
            <InsightList title={t.insight.risks} items={d.risks} onJump={onJump} tone="warn" />
          </div>

          <section className="card">
            <h2 className="mb-3 text-lg font-bold">{t.insight.recommendations}</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {HORIZONS.map((h) => {
                const recs = d.recommendations.filter((r) => r.horizon === h)
                return (
                  <div key={h} className="min-w-0">
                    <h3 className="mb-2 border-b border-line pb-1 font-semibold">{t.insight.horizons[h]}</h3>
                    {recs.length === 0 ? <p className="text-sm text-muted">{t.insight.noRecommendations}</p> : (
                      <ul className="space-y-4">
                        {recs.map((r, i) => (
                          <li key={i} className="text-sm">
                            <div className="font-semibold">{r.title}</div>
                            <p>{r.why}</p>
                            <p className="mt-1"><span className="font-medium text-accent">{t.insight.nextStep}</span> {r.nextStep}</p>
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
            <h2 className="mb-3 text-lg font-bold">{t.insight.gaps}</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {d.dataGaps.map((g, i) => <li key={i}>{g}</li>)}
              {failed.map((id) => <li key={id} className="text-warn">{t.insight.failedSection(t.sections[id])}</li>)}
              {d.dataGaps.length === 0 && failed.length === 0 && <li className="text-muted">{t.insight.noGaps}</li>}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
