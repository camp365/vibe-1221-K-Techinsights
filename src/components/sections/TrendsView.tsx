import { TREND_STAGES, fmtList } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { SourceRefs } from '../Sources.tsx'

export function TrendsView({ result }: { result: SectionResult<'trends'> }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {TREND_STAGES.map((stage) => {
        const items = result.data.items.filter((i) => i.stage === stage)
        return (
          <section key={stage} aria-label={`${stage} 단계`} className="min-w-0 rounded-md border border-line bg-white p-3">
            <h4 className="mb-2 border-b border-line pb-1 font-semibold">
              {stage} <span className="text-sm font-normal text-muted tabular-nums">({items.length}개)</span>
            </h4>
            {items.length === 0 ? (
              <p className="text-sm text-muted">해당 항목 없음</p>
            ) : (
              <ul className="space-y-3">
                {items.map((i, n) => (
                  <li key={n} className="text-sm">
                    <div className="font-medium">{i.theme}</div>
                    <p className="text-ink">{i.description}</p>
                    <p className="text-xs text-muted">주요 주체: {fmtList(i.keyPlayers)}</p>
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
