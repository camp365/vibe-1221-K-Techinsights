import { clampScore, fmtList, riskScore } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { SourceRefs } from '../Sources.tsx'
import { TableWrap } from '../TableWrap.tsx'

const LEVELS = [1, 2, 3, 4, 5]

const cellTone = (score: number) =>
  score >= 15 ? 'bg-warn-soft border-warn/50' : score >= 8 ? 'bg-[#FDF7EC] border-line' : 'bg-white border-line'

export function SupplyChainView({ result }: { result: SectionResult<'supplyChain'> }) {
  const risks = result.data.risks.map((r, i) => ({
    ...r, no: i + 1, l: clampScore(r.likelihood), im: clampScore(r.impact), score: riskScore(r.likelihood, r.impact),
  }))

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">가능성과 영향은 AI 평가 점수(1~5)이며, 위험 점수는 코드가 두 값을 곱해 계산했습니다.</p>
      <figure className="max-w-full overflow-x-auto rounded-md border border-line bg-white p-3">
        <figcaption className="mb-2 text-sm text-muted">가능성 × 영향 매트릭스. 칸 안의 번호는 아래 표의 번호입니다.</figcaption>
        <div className="grid min-w-[320px] grid-cols-[auto_repeat(5,minmax(48px,1fr))] gap-1 text-xs" role="table" aria-label="가능성×영향 매트릭스">
          {[...LEVELS].reverse().map((l) => (
            <div key={l} role="row" className="contents">
              <div role="rowheader" className="flex items-center justify-end pr-1 text-muted tabular-nums">가능성 {l}</div>
              {LEVELS.map((im) => {
                const here = risks.filter((r) => r.l === l && r.im === im)
                const score = l * im
                return (
                  <div
                    key={im}
                    role="cell"
                    aria-label={`가능성 ${l}, 영향 ${im}, 점수 ${score}${here.length ? `, 항목 ${here.map((r) => r.no).join(', ')}번` : ''}`}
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
            {LEVELS.map((im) => <div key={im} role="columnheader" className="text-center text-muted tabular-nums">영향 {im}</div>)}
          </div>
        </div>
      </figure>
      <TableWrap caption="공급망 리스크와 대응 방안">
        <thead>
          <tr>
            <th>#</th><th>부품·소재·공정</th><th>위험</th><th>의존 국가</th><th>가능성</th><th>영향</th>
            <th>AI 평가 점수</th><th>대응 방안</th><th>출처</th>
          </tr>
        </thead>
        <tbody>
          {risks.map((r) => (
            <tr key={r.no}>
              <td className="tabular-nums">{r.no}</td>
              <td className="min-w-32 font-medium">{r.item}</td>
              <td className="min-w-40">{r.risk}</td>
              <td className="min-w-24">{fmtList(r.dependentCountries)}</td>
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
