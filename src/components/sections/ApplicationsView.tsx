import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtList, fmtPct, fmtText } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { SourceRefs } from '../Sources.tsx'
import { Na, TableWrap } from '../TableWrap.tsx'

export function ApplicationsView({ result }: { result: SectionResult<'applications'> }) {
  const { fields } = result.data
  const chartData = fields
    .filter((f) => f.growthPct != null)
    .map((f) => ({ name: f.name, growth: f.growthPct }))
    .sort((a, b) => (b.growth ?? 0) - (a.growth ?? 0))
  const omitted = fields.length - chartData.length

  return (
    <div className="space-y-4">
      {chartData.length > 0 && (
        <figure className="rounded-md border border-line bg-white p-3">
          <figcaption className="mb-2 text-sm text-muted">
            적용 분야별 연평균 성장률(%). 같은 내용은 아래 표에 있습니다.
            {omitted > 0 && ` 성장률이 공개되지 않은 ${omitted}개 분야는 그래프에서 제외했습니다.`}
          </figcaption>
          <div style={{ height: Math.max(160, chartData.length * 44) }} role="img" aria-label="적용 분야별 성장률 가로 막대그래프. 수치는 아래 표 참조.">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D9DED9" horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={96} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => [fmtPct(Number(v)), '연평균 성장률']} />
                <Bar dataKey="growth" fill="#0B6B66" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </figure>
      )}
      <TableWrap caption="적용 분야별 성장성">
        <thead>
          <tr><th>적용 분야</th><th>연평균 성장률</th><th>기간</th><th>성장 요인</th><th>도입 장벽</th><th>출처</th></tr>
        </thead>
        <tbody>
          {fields.map((f, i) => (
            <tr key={i}>
              <td className="min-w-28 font-medium">{f.name}</td>
              <td className="text-right whitespace-nowrap"><Na value={fmtPct(f.growthPct)} /></td>
              <td className="whitespace-nowrap"><Na value={fmtText(f.period)} /></td>
              <td className="min-w-40"><Na value={fmtList(f.drivers)} /></td>
              <td className="min-w-40"><Na value={fmtList(f.barriers)} /></td>
              <td><SourceRefs ids={f.sourceIds} sources={result.sources} /></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </div>
  )
}
