import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtList, fmtPct, fmtText } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { useLanguage } from '../../lib/language.ts'
import { SourceRefs } from '../Sources.tsx'
import { Na, TableWrap } from '../TableWrap.tsx'

export function ApplicationsView({ result }: { result: SectionResult<'applications'> }) {
  const { language, t } = useLanguage()
  const { fields } = result.data
  const chartData = fields
    .filter((f) => f.growthPct != null)
    .map((f) => ({ name: f.name, growth: f.growthPct }))
    .sort((a, b) => (b.growth ?? 0) - (a.growth ?? 0))
  const omitted = fields.length - chartData.length

  return (
    <div className="space-y-4">
      {chartData.length > 0 && (
        <figure className="rounded-md border border-line bg-surface p-3">
          <figcaption className="mb-2 text-sm text-muted">
            {t.views.applicationCaption}
            {omitted > 0 && t.views.omitted(omitted)}
          </figcaption>
          <div style={{ height: Math.max(160, chartData.length * 44) }} role="img" aria-label={t.views.applicationChart}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={96} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => [fmtPct(Number(v), language), t.views.annualGrowth]} />
                <Bar dataKey="growth" fill="var(--color-accent)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </figure>
      )}
      <TableWrap caption={t.views.applicationTable}>
        <thead>
          <tr>
            <th>{t.views.applicationField}</th><th>{t.views.annualGrowth}</th><th>{t.views.period}</th>
            <th>{t.views.drivers}</th><th>{t.views.barriers}</th><th>{t.report.sources}</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((f, i) => (
            <tr key={i}>
              <td className="min-w-28 font-medium">{f.name}</td>
              <td className="text-right whitespace-nowrap"><Na value={fmtPct(f.growthPct, language)} /></td>
              <td className="whitespace-normal"><Na value={fmtText(f.period, language)} /></td>
              <td className="min-w-40"><Na value={fmtList(f.drivers, language)} /></td>
              <td className="min-w-40"><Na value={fmtList(f.barriers, language)} /></td>
              <td><SourceRefs ids={f.sourceIds} sources={result.sources} /></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </div>
  )
}
