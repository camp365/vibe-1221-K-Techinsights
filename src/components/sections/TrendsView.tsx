import { TREND_STAGES, fmtList } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { useLanguage } from '../../lib/language.ts'
import { SourceRefs } from '../Sources.tsx'

export function TrendsView({ result }: { result: SectionResult<'trends'> }) {
  const { language, t } = useLanguage()
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {TREND_STAGES.map((stage) => {
        const items = result.data.items.filter((i) => i.stage === stage)
        const label = t.format.stages[stage]
        return (
          <section key={stage} aria-label={t.views.stageLabel(label)} className="min-w-0 rounded-md border border-line bg-surface p-3">
            <h4 className="mb-2 border-b border-line pb-1 font-semibold">
              {label} <span className="text-sm font-normal text-muted tabular-nums">{t.views.itemCount(items.length)}</span>
            </h4>
            {items.length === 0 ? (
              <p className="text-sm text-muted">{t.views.noItems}</p>
            ) : (
              <ul className="space-y-3">
                {items.map((i, n) => (
                  <li key={n} className="text-sm">
                    <div className="font-medium">{i.theme}</div>
                    <p className="text-ink">{i.description}</p>
                    <p className="text-xs text-muted">{t.views.keyPlayers} {fmtList(i.keyPlayers, language)}</p>
                    <div className="mt-1"><SourceRefs ids={i.sourceIds} sources={result.sources} /></div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
