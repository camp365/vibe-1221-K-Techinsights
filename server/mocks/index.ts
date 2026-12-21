import type { InsightsResult, SectionDataMap, SectionId, SectionResult, Source } from '../../shared/schema.ts'
import { applicationsMock, applicationsSources } from './applications.ts'
import { competitorsMock, competitorsSources } from './competitors.ts'
import { insightsMock } from './insights.ts'
import { ipcMock, ipcSources } from './ipc.ts'
import { ksicMock, ksicSources } from './ksic.ts'
import { marketMock, marketSources } from './market.ts'
import { productsMock, productsSources } from './products.ts'
import { supplyChainMock, supplyChainSources } from './supplyChain.ts'
import { trendsMock, trendsSources } from './trends.ts'

export const MOCK_MODEL = 'mock'

const mocks: { [K in SectionId]: { data: SectionDataMap[K]; sources: Source[] } } = {
  market: { data: marketMock, sources: marketSources },
  competitors: { data: competitorsMock, sources: competitorsSources },
  products: { data: productsMock, sources: productsSources },
  ksic: { data: ksicMock, sources: ksicSources },
  ipc: { data: ipcMock, sources: ipcSources },
  trends: { data: trendsMock, sources: trendsSources },
  supplyChain: { data: supplyChainMock, sources: supplyChainSources },
  applications: { data: applicationsMock, sources: applicationsSources },
}

export const mockDelay = () => new Promise((resolve) => setTimeout(resolve, 1000 + Math.random() * 1000))

export function mockSection(id: SectionId): SectionResult {
  const { data, sources } = mocks[id]
  return {
    id, data, sources, model: MOCK_MODEL, generatedAt: new Date().toISOString(), isMock: true,
  } as SectionResult
}

export function mockInsights(): InsightsResult {
  return { data: insightsMock, model: MOCK_MODEL, generatedAt: new Date().toISOString(), isMock: true }
}
