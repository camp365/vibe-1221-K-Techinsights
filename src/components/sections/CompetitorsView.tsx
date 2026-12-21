import { fmtList, fmtText } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { SourceRefs } from '../Sources.tsx'
import { Na, TableWrap } from '../TableWrap.tsx'

export function CompetitorsView({ result }: { result: SectionResult<'competitors'> }) {
  return (
    <TableWrap caption="경쟁사 비교표">
      <thead>
        <tr>
          <th>기업</th><th>국가</th><th>위치</th><th>주요 제품</th><th>강점</th><th>약점</th><th>최근 동향</th><th>출처</th>
        </tr>
      </thead>
      <tbody>
        {result.data.companies.map((c, i) => (
          <tr key={i}>
            <td className="min-w-36 font-medium">{c.name}</td>
            <td className="whitespace-nowrap"><Na value={fmtText(c.country)} /></td>
            <td className="min-w-32"><Na value={fmtText(c.position)} /></td>
            <td className="min-w-40"><Na value={fmtList(c.keyProducts)} /></td>
            <td className="min-w-40"><Na value={fmtList(c.strengths)} /></td>
            <td className="min-w-40"><Na value={fmtList(c.weaknesses)} /></td>
            <td className="min-w-48"><Na value={fmtText(c.recentMove)} /></td>
            <td><SourceRefs ids={c.sourceIds} sources={result.sources} /></td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  )
}
