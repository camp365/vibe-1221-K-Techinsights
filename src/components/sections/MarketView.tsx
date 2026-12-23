import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtNum, fmtPct, fmtYear } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { CAGR_TOLERANCE_PP, cagrCheck } from '../../../shared/verify.ts'
import { useLanguage } from '../../lib/language.ts'
import { SourceRefs } from '../Sources.tsx'
import { Na, TableWrap } from '../TableWrap.tsx'

export function MarketView({ result }: { result: SectionResult<'market'> }) {
  const { language, t } = useLanguage()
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
        <figure className="rounded-md border border-line bg-surface p-3">
          <figcaption className="mb-2 text-sm text-muted">{t.views.marketCaption}</figcaption>
          <div className="h-72" role="img" aria-label={t.views.marketChart}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
                <YAxis tick={{ fontSize: 12 }} width={40} />
                <Tooltip
                  formatter={(v, key, item) => {
                    const p = item.payload as (typeof chartData)[number]
                    const year = key === 'base' ? p.baseYear : p.forecastYear
                    return [`${fmtNum(Number(v), 2, language)} ${t.views.billionUsd}`, `${key === 'base' ? t.views.base : t.views.forecast} (${year ?? t.views.unknownYear})`]
                  }}
                />
                <Legend formatter={(v) => (v === 'base' ? t.views.baseValue : t.views.forecastValue)} />
                <Bar dataKey="base" fill="var(--color-accent)" />
                <Bar dataKey="forecast" fill="var(--color-chart-forecast)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </figure>
      )}
      <TableWrap caption={t.views.marketTable}>
        <thead>
          <tr>
            <th>{t.views.publisher}</th><th>{t.views.scope}</th><th>{t.views.baseYear}</th><th>{t.views.baseValueCol}</th>
            <th>{t.views.forecastYear}</th><th>{t.views.forecastValueCol}</th><th>{t.views.publishedCagr}</th><th>{t.views.calculatedCagr}</th><th>{t.report.sources}</th>
          </tr>
        </thead>
        <tbody>
          {estimates.map((e, i) => {
            const cagr = cagrCheck(e)
            return (
              <tr key={i}>
                <td className="min-w-32 font-medium">{e.publisher}</td>
                <td className="min-w-48">{e.scope}</td>
                <td><Na value={fmtYear(e.baseYear, language)} /></td>
                <td className="text-right"><Na value={fmtNum(e.baseValueUsdB, 2, language)} /></td>
                <td><Na value={fmtYear(e.forecastYear, language)} /></td>
                <td className="text-right"><Na value={fmtNum(e.forecastValueUsdB, 2, language)} /></td>
                <td className="text-right"><Na value={fmtPct(e.publishedCagrPct, language)} /></td>
                <td className="text-right">
                  {cagr.calculated == null ? <span className="text-muted">{t.report.cannotCalculate}</span> : fmtPct(cagr.calculated, language)}
                  {cagr.mismatch && (
                    <span className="mt-1 block rounded border border-warn/60 px-1.5 py-0.5 text-xs font-medium whitespace-normal text-warn">
                      {t.format.cagrMismatch}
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
        {t.views.cagrNote(CAGR_TOLERANCE_PP)}
      </p>
    </div>
  )
}
