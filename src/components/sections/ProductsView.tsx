import { fmtPrice, fmtText } from '../../../shared/format.ts'
import type { SectionResult } from '../../../shared/schema.ts'
import { SourceRefs } from '../Sources.tsx'
import { Na, TableWrap } from '../TableWrap.tsx'

export function ProductsView({ result }: { result: SectionResult<'products'> }) {
  const { items, specKeys } = result.data
  const specValue = (i: (typeof items)[number], key: string) => fmtText(i.specs.find((s) => s.key === key)?.value)

  return (
    <TableWrap caption="제품 스펙 비교표. 행은 스펙, 열은 제품">
      <thead>
        <tr>
          <th scope="col">항목</th>
          {items.map((i, n) => <th key={n} scope="col" className="min-w-36">{i.name}</th>)}
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">제조사</th>
          {items.map((i, n) => <td key={n}>{i.maker}</td>)}
        </tr>
        <tr>
          <th scope="row">가격 (원래 통화)</th>
          {items.map((i, n) => (
            <td key={n} className="whitespace-nowrap">
              <Na value={fmtPrice(i.priceMin, i.priceMax, i.currency)} />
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
          <th scope="row">출처</th>
          {items.map((i, n) => <td key={n}><SourceRefs ids={i.sourceIds} sources={result.sources} /></td>)}
        </tr>
      </tbody>
    </TableWrap>
  )
}
