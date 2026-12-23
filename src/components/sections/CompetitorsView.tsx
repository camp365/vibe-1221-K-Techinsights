import { fmtList, fmtText } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { useLanguage } from '../../lib/language.ts'
import { SourceRefs } from '../Sources.tsx'
import { Na, TableWrap } from '../TableWrap.tsx'

export function CompetitorsView({ result }: { result: SectionResult<'competitors'> }) {
  const { language, t } = useLanguage()
  return (
    <TableWrap caption={t.views.competitorsTable}>
      <thead>
        <tr>
          <th>{t.views.company}</th><th>{t.views.country}</th><th>{t.views.position}</th><th>{t.views.keyProducts}</th>
          <th>{t.views.strengths}</th><th>{t.views.weaknesses}</th><th>{t.views.recentMove}</th><th>{t.report.sources}</th>
        </tr>
      </thead>
      <tbody>
        {result.data.companies.map((c, i) => (
          <tr key={i}>
            <td className="min-w-36 font-medium">{c.name}</td>
            <td className="whitespace-normal"><Na value={fmtText(c.country, language)} /></td>
            <td className="min-w-32"><Na value={fmtText(c.position, language)} /></td>
            <td className="min-w-40"><Na value={fmtList(c.keyProducts, language)} /></td>
            <td className="min-w-40"><Na value={fmtList(c.strengths, language)} /></td>
            <td className="min-w-40"><Na value={fmtList(c.weaknesses, language)} /></td>
            <td className="min-w-48"><Na value={fmtText(c.recentMove, language)} /></td>
            <td><SourceRefs ids={c.sourceIds} sources={result.sources} /></td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  )
}
