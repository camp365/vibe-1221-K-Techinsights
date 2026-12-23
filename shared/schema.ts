import { z } from 'zod'
import { LANGUAGES, type Language } from './language.ts'

export const SECTION_IDS = ['market', 'competitors', 'products', 'ksic', 'ipc', 'trends', 'supplyChain', 'applications'] as const
export type SectionId = (typeof SECTION_IDS)[number]

const src = z.array(z.string()).describe('근거 출처 ID. 예: ["S1","S3"]. 근거가 없으면 빈 배열')

export const sectionSchemas = {
  market: z.object({
    summary: z.string(),
    estimates: z.array(z.object({
      publisher: z.string(), scope: z.string().describe('조사기관의 시장 정의 범위'),
      baseYear: z.number().nullable(), baseValueUsdB: z.number().nullable(),
      forecastYear: z.number().nullable(), forecastValueUsdB: z.number().nullable(),
      publishedCagrPct: z.number().nullable(), sourceIds: src,
    })),
  }),
  competitors: z.object({
    summary: z.string(),
    companies: z.array(z.object({
      name: z.string(), country: z.string(), position: z.string(), keyProducts: z.array(z.string()),
      strengths: z.array(z.string()), weaknesses: z.array(z.string()), recentMove: z.string().nullable(), sourceIds: src,
    })),
  }),
  products: z.object({
    summary: z.string(),
    specKeys: z.array(z.string()).describe('모든 제품에 공통 적용할 비교 스펙 항목 4~6개, 단위 포함'),
    items: z.array(z.object({
      name: z.string(), maker: z.string(),
      priceMin: z.number().nullable(), priceMax: z.number().nullable(), currency: z.string().nullable(), priceNote: z.string().nullable(),
      specs: z.array(z.object({ key: z.string(), value: z.string().nullable() })), sourceIds: src,
    })),
  }),
  ksic: z.object({
    summary: z.string(),
    codes: z.array(z.object({ code: z.string().describe('5자리 세세분류 숫자'), name: z.string(), reason: z.string(), sourceIds: src })),
  }),
  ipc: z.object({
    summary: z.string(),
    codes: z.array(z.object({ code: z.string().describe('예: G01H 1/00'), title: z.string(), reason: z.string(), sourceIds: src })),
  }),
  trends: z.object({
    summary: z.string(),
    items: z.array(z.object({
      theme: z.string(), description: z.string(), stage: z.enum(['연구', '실증', '상용화']), keyPlayers: z.array(z.string()), sourceIds: src,
    })),
  }),
  supplyChain: z.object({
    summary: z.string(),
    risks: z.array(z.object({
      item: z.string().describe('부품·소재·공정'), risk: z.string(), dependentCountries: z.array(z.string()),
      likelihood: z.number().describe('1~5 정수'), impact: z.number().describe('1~5 정수'), mitigation: z.string(), sourceIds: src,
    })),
  }),
  applications: z.object({
    summary: z.string(),
    fields: z.array(z.object({
      name: z.string(), growthPct: z.number().nullable().describe('연평균 성장률 %'), period: z.string().nullable(),
      drivers: z.array(z.string()), barriers: z.array(z.string()), sourceIds: src,
    })),
  }),
} as const

const insight = z.object({ title: z.string(), detail: z.string(), evidence: z.array(z.enum(SECTION_IDS)) })

export const insightsSchema = z.object({
  headline: z.string().describe('가장 중요한 결론 한 문장'),
  summary: z.string(),
  opportunities: z.array(insight),
  risks: z.array(insight),
  recommendations: z.array(z.object({
    title: z.string(), why: z.string(), horizon: z.enum(['단기', '중기', '장기']), nextStep: z.string(), evidence: z.array(z.enum(SECTION_IDS)),
  })),
  dataGaps: z.array(z.string()),
})

export const SECTION_LABELS: Record<SectionId, string> = {
  market: '글로벌 시장 규모',
  competitors: '경쟁사 분석',
  products: '가격대·제품 스펙',
  ksic: '한국표준산업분류',
  ipc: '특허 국제분류',
  trends: 'R&D 트렌드',
  supplyChain: '공급망 리스크',
  applications: '적용 분야별 성장성',
}

export const REGIONS = ['글로벌', '한국', '북미', '유럽', '아시아'] as const
export type Region = (typeof REGIONS)[number]

export const analysisInputSchema = z.object({
  topic: z.string().trim()
    .min(2, '2자 이상 입력해 주세요.')
    .max(100, '100자 이내로 입력해 주세요.'),
  description: z.string().trim().max(1000, '1,000자 이내로 입력해 주세요.'),
  applicationField: z.string().trim().max(200, '200자 이내로 입력해 주세요.'),
  competitors: z.string().trim().max(300, '300자 이내로 입력해 주세요.'),
  region: z.enum(REGIONS, '대상 지역을 목록에서 골라 주세요.'),
  sections: z.array(z.enum(SECTION_IDS)).min(1, '조사 항목을 1개 이상 선택해 주세요.'),
  language: z.enum(LANGUAGES).optional(),
})
export type AnalysisInput = z.infer<typeof analysisInputSchema>

export const INPUT_FIELD_LABELS: Record<keyof AnalysisInput, string> = {
  topic: '기술·제품명',
  description: '기술 설명',
  applicationField: '관심 적용 분야',
  competitors: '알고 있는 경쟁사',
  region: '대상 지역',
  sections: '조사 항목',
  language: '언어',
}

export type SectionDataMap = { [K in SectionId]: z.infer<(typeof sectionSchemas)[K]> }
export type Insights = z.infer<typeof insightsSchema>

export const sourceSchema = z.object({ id: z.string(), url: z.string(), title: z.string() })
export type Source = z.infer<typeof sourceSchema>

export type CodeCheckStatus = 'verified' | 'notFound' | 'unverified' | 'formatOk' | 'formatError'
export const codeCheckSchema = z.object({
  code: z.string(),
  status: z.enum(['verified', 'notFound', 'unverified', 'formatOk', 'formatError']),
  officialName: z.string().nullable(),
})
export type CodeCheck = z.infer<typeof codeCheckSchema>

export type SectionResult<K extends SectionId = SectionId> = {
  [P in K]: {
    id: P
    data: SectionDataMap[P]
    sources: Source[]
    codeChecks?: CodeCheck[]
    model: string
    generatedAt: string
    isMock: boolean
    language?: Language
  }
}[K]

export type InsightsResult = {
  data: Insights
  model: string
  generatedAt: string
  isMock: boolean
  language?: Language
}

export const sectionRequestSchema = z.object({
  sectionId: z.enum(SECTION_IDS, '조사 항목 ID가 올바르지 않습니다.'),
  input: analysisInputSchema,
})
export type SectionRequest = z.infer<typeof sectionRequestSchema>

export const insightsRequestSchema = z.object({
  input: analysisInputSchema,
  language: z.enum(LANGUAGES).optional(),
  sections: z.array(z.object({
    id: z.enum(SECTION_IDS),
    data: z.unknown(),
  })).min(1, '성공한 조사 항목이 1개 이상 있어야 합니다.'),
  failed: z.array(z.enum(SECTION_IDS)),
})
export type InsightsRequest = z.infer<typeof insightsRequestSchema>

export type HealthResponse = {
  ok: boolean
  hasApiKey: boolean
  model: string
  mock: boolean
  ksicCount: number
}

export function parseSectionResult(raw: unknown): SectionResult {
  const base = z.object({
    id: z.enum(SECTION_IDS),
    data: z.unknown(),
    sources: z.array(sourceSchema),
    codeChecks: z.array(codeCheckSchema).optional(),
    model: z.string(),
    generatedAt: z.string(),
    isMock: z.boolean(),
    language: z.enum(LANGUAGES).optional(),
  }).parse(raw)
  const data = sectionSchemas[base.id].parse(base.data)
  return { ...base, data } as SectionResult
}

export function parseInsightsResult(raw: unknown): InsightsResult {
  return z.object({
    data: insightsSchema,
    model: z.string(),
    generatedAt: z.string(),
    isMock: z.boolean(),
    language: z.enum(LANGUAGES).optional(),
  }).parse(raw)
}

export const translationRequestSchema = z.object({
  target: z.enum(LANGUAGES),
  kind: z.union([z.enum(SECTION_IDS), z.literal('insights')]),
  data: z.unknown(),
  sources: z.array(sourceSchema).optional(),
  codeChecks: z.array(codeCheckSchema).optional(),
})
export type TranslationRequest = z.infer<typeof translationRequestSchema>
