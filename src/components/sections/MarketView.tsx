import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtNum, fmtPct, fmtYear } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { CAGR_MISMATCH_LABEL, CAGR_TOLERANCE_PP, cagrCheck } from '../../../shared/verify.ts'
import { SourceRefs } from '../Sources.tsx'
import { Na, TableWrap } from '../TableWrap.tsx'

export function MarketView({ result }: { result: SectionResult<'market'> }) {
  const { estimates } = result.data
  const chartData = estimates
    .filter((e) => e.baseValueUsdB != null || e.forecastValueUsdB != null)
    .map((e) => ({
      name: e.publisher.replace(/\s*\(.*\)$/, ''),
      base: e.baseValueUsdB,
      forecast: e.forecastValueUsdB,
      baseYear: e.baseYear,
      forecastYear: e.forecastYear,
    }))

  return (
    <div className="space-y-4">
      {chartData.length > 0 && (
        <figure className="rounded-md border border-line bg-white p-3">
          <figcaption className="mb-2 text-sm text-muted">조사기관별 기준값과 예측값 (십억 USD). 같은 내용은 아래 표에 있습니다.</figcaption>
          <div className="h-72" role="img" aria-label="조사기관별 시장 규모 막대그래프. 수치는 아래 표 참조.">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D9DED9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
                <YAxis tick={{ fontSize: 12 }} width={40} />
                <Tooltip
                  formatter={(v, key, item) => {
                    const p = item.payload as (typeof chartData)[number]
                    const year = key === 'base' ? p.baseYear : p.forecastYear
                    return [`${fmtNum(Number(v))} 십억 USD`, `${key === 'base' ? '기준' : '예측'} (${year ?? '연도 미상'})`]
                  }}
                />
                <Legend formatter={(v) => (v === 'base' ? '기준연도 값' : '예측연도 값')} />
                <Bar dataKey="base" fill="#0B6B66" />
                <Bar dataKey="forecast" fill="#8FBFBA" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </figure>
      )}
      <TableWrap caption="조사기관별 시장 규모 추정">
        <thead>
          <tr>
            <th>조사기관</th><th>시장 정의 범위</th><th>기준연도</th><th>기준값 (십억 USD)</th>
            <th>예측연도</th><th>예측값 (십억 USD)</th><th>발표 CAGR</th><th>계산 CAGR</th><th>출처</th>
          </tr>
        </thead>
        <tbody>
          {estimates.map((e, i) => {
            const cagr = cagrCheck(e)
            return (
              <tr key={i}>
                <td className="min-w-32 font-medium">{e.publisher}</td>
                <td className="min-w-48">{e.scope}</td>
                <td><Na value={fmtYear(e.baseYear)} /></td>
                <td className="text-right"><Na value={fmtNum(e.baseValueUsdB)} /></td>
                <td><Na value={fmtYear(e.forecastYear)} /></td>
                <td className="text-right"><Na value={fmtNum(e.forecastValueUsdB)} /></td>
                <td className="text-right"><Na value={fmtPct(e.publishedCagrPct)} /></td>
                <td className="text-right">
                  {cagr.calculated == null ? <span className="text-muted">계산 불가</span> : fmtPct(cagr.calculated)}
                  {cagr.mismatch && (
                    <span className="mt-1 block rounded border border-warn/60 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-warn">
                      {CAGR_MISMATCH_LABEL}
                    </span>
                  )}
                </td>
                <td><SourceRefs ids={e.sourceIds} sources={result.sources} /></td>
              </tr>
            )
          })}
        </tbody>
      </TableWrap>
      <p className="text-sm text-muted">
        계산 CAGR은 기준값과 예측값으로 코드가 계산한 값입니다. 발표 CAGR과 {CAGR_TOLERANCE_PP}%p 이상 차이 나면 표시합니다.
      </p>
    </div>
  )
}
