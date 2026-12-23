import { clampScore, fmtList, riskScore } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { useLanguage } from '../../lib/language.ts'
import { SourceRefs } from '../Sources.tsx'
import { TableWrap } from '../TableWrap.tsx'

const LEVELS = [1, 2, 3, 4, 5]

const cellTone = (score: number) =>
  score >= 15 ? 'bg-warn-soft border-warn/50' : score >= 8 ? 'bg-warn-mid border-line' : 'bg-surface border-line'

export function SupplyChainView({ result }: { result: SectionResult<'supplyChain'> }) {
  const { language, t } = useLanguage()
  const risks = result.data.risks.map((r, i) => ({
    ...r, no: i + 1, l: clampScore(r.likelihood), im: clampScore(r.impact), score: riskScore(r.likelihood, r.impact),
  }))

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{t.views.riskNote}</p>
      <figure className="max-w-full overflow-x-auto rounded-md border border-line bg-surface p-3">
        <figcaption className="mb-2 text-sm text-muted">{t.views.matrixCaption}</figcaption>
        <div className="grid min-w-[320px] grid-cols-[auto_repeat(5,minmax(48px,1fr))] gap-1 text-xs" role="table" aria-label={t.views.matrix}>
          {[...LEVELS].reverse().map((l) => (
            <div key={l} role="row" className="contents">
              <div role="rowheader" className="flex items-center justify-end pr-1 text-muted tabular-nums">{t.views.likelihood(l)}</div>
              {LEVELS.map((im) => {
                const here = risks.filter((r) => r.l === l && r.im === im)
                const score = l * im
                return (
                  <div
                    key={im}
                    role="cell"
                    aria-label={t.views.matrixCell(l, im, score, here.map((r) => r.no).join(', '))}
                    className={`flex min-h-12 flex-col justify-between rounded border p-1 ${cellTone(score)}`}
                  >
                    <span className="text-[10px] text-muted tabular-nums">{score}</span>
                    <span className="font-semibold tabular-nums">{here.map((r) => `#${r.no}`).join(' ')}</span>
                  </div>
                )
              })}
            </div>
          ))}
          <div role="row" className="contents">
            <div />
            {LEVELS.map((im) => <div key={im} role="columnheader" className="text-center text-muted tabular-nums">{t.views.impact(im)}</div>)}
          </div>
        </div>
      </figure>
      <TableWrap caption={t.views.supplyTable}>
        <thead>
          <tr>
            <th>#</th><th>{t.views.part}</th><th>{t.views.risk}</th><th>{t.views.countries}</th><th>{t.views.likelihoodCol}</th><th>{t.views.impactCol}</th>
            <th>{t.views.aiScore}</th><th>{t.views.mitigation}</th><th>{t.report.sources}</th>
          </tr>
        </thead>
        <tbody>
          {risks.map((r) => (
            <tr key={r.no}>
              <td className="tabular-nums">{r.no}</td>
              <td className="min-w-32 font-medium">{r.item}</td>
              <td className="min-w-40">{r.risk}</td>
              <td className="min-w-24">{fmtList(r.dependentCountries, language)}</td>
              <td className="text-right">{r.l}</td>
              <td className="text-right">{r.im}</td>
              <td className={`text-right font-semibold ${r.score >= 15 ? 'text-warn' : ''}`}>{r.score}</td>
              <td className="min-w-40">{r.mitigation}</td>
              <td><SourceRefs ids={r.sourceIds} sources={result.sources} /></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </div>
  )
}
