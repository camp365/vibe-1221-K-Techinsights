import { fmtPrice, fmtText } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { useLanguage } from '../../lib/language.ts'
import { SourceRefs } from '../Sources.tsx'
import { Na, TableWrap } from '../TableWrap.tsx'

export function ProductsView({ result }: { result: SectionResult<'products'> }) {
  const { language, t } = useLanguage()
  const { items, specKeys } = result.data
  const specValue = (i: (typeof items)[number], key: string) => fmtText(i.specs.find((s) => s.key === key)?.value, language)

  return (
    <TableWrap caption={t.views.productsTable}>
      <thead>
        <tr>
          <th scope="col">{t.report.item}</th>
          {items.map((i, n) => <th key={n} scope="col" className="min-w-36">{i.name}</th>)}
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">{t.report.maker}</th>
          {items.map((i, n) => <td key={n}>{i.maker}</td>)}
        </tr>
        <tr>
          <th scope="row">{t.report.price}</th>
          {items.map((i, n) => (
            <td key={n} className="whitespace-nowrap">
              <Na value={fmtPrice(i.priceMin, i.priceMax, i.currency, language)} />
              {i.priceNote && <div className="text-xs whitespace-normal text-muted">{i.priceNote}</div>}
            </td>
          ))}
        </tr>
        {specKeys.map((k) => (
          <tr key={k}>
            <th scope="row" className="!whitespace-normal">{k}</th>
            {items.map((i, n) => <td key={n}><Na value={specValue(i, k)} /></td>)}
          </tr>
        ))}
        <tr>
          <th scope="row">{t.report.sources}</th>
          {items.map((i, n) => <td key={n}><SourceRefs ids={i.sourceIds} sources={result.sources} /></td>)}
        </tr>
      </tbody>
    </TableWrap>
  )
}
