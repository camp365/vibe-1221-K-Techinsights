import type { SectionResult } from '../../../shared/schema.ts'
import { SourceList } from '../Sources.tsx'
import { ApplicationsView } from './ApplicationsView.tsx'
import { CodesView } from './CodesView.tsx'
import { CompetitorsView } from './CompetitorsView.tsx'
import { MarketView } from './MarketView.tsx'
import { ProductsView } from './ProductsView.tsx'
import { SupplyChainView } from './SupplyChainView.tsx'
import { TrendsView } from './TrendsView.tsx'

function Body({ result }: { result: SectionResult }) {
  switch (result.id) {
    case 'market': return <MarketView result={result} />
    case 'competitors': return <CompetitorsView result={result} />
    case 'products': return <ProductsView result={result} />
    case 'ksic':
    case 'ipc': return <CodesView result={result} />
    case 'trends': return <TrendsView result={result} />
    case 'supplyChain': return <SupplyChainView result={result} />
    case 'applications': return <ApplicationsView result={result} />
  }
}

export function SectionView({ result }: { result: SectionResult }) {
  return (
    <div>
      <p className="mb-4 leading-7">{result.data.summary}</p>
      <Body result={result} />
      <SourceList sources={result.sources} />
    </div>
  )
}
