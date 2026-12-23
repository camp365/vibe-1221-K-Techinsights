import type { Language } from './language.ts'
import { MESSAGES } from './messages.ts'
import type { CodeCheckStatus, SectionResult } from './schema.ts'

export const NA = '공개 정보 없음'
export const MOCK_NOTICE = '샘플 데이터입니다. 실제 조사 결과가 아닙니다.'

export const ERROR_MESSAGES = {
  401: '접속 코드를 확인해 주세요.',
  429: '요청이 많거나 API 한도를 넘었습니다. 잠시 후 다시 시도해 주세요.',
  502: '조사 결과를 받지 못했습니다. 다시 시도해 주세요.',
  503: '서버 환경변수를 확인해 주세요.',
  504: '조사 시간이 초과되었습니다. 이 항목만 다시 시도해 주세요.',
} as const

export const naText = (language: Language = 'ko') => MESSAGES[language].format.na

export const fmtNum = (n: number | null | undefined, maxDigits = 2, language: Language = 'ko') =>
  n == null || !Number.isFinite(n) ? naText(language) : n.toLocaleString('en-US', { maximumFractionDigits: maxDigits })

export const fmtYear = (n: number | null | undefined, language: Language = 'ko') =>
  n == null || !Number.isFinite(n) ? naText(language) : String(Math.round(n))

export const fmtPct = (n: number | null | undefined, language: Language = 'ko') =>
  n == null ? naText(language) : `${fmtNum(n, 1, language)}%`

export const fmtText = (s: string | null | undefined, language: Language = 'ko') =>
  s == null || s.trim() === '' ? naText(language) : s

export const fmtList = (list: string[], language: Language = 'ko') => (list.length === 0 ? naText(language) : list.join(', '))

export function fmtPrice(min: number | null, max: number | null, currency: string | null, language: Language = 'ko') {
  if (min == null && max == null) return naText(language)
  const cur = currency ?? MESSAGES[language].format.unknownCurrency
  if (min != null && max != null && min !== max) return `${cur} ${fmtNum(min)} ~ ${fmtNum(max)}`
  return `${cur} ${fmtNum(min ?? max)}`
}

export const clampScore = (n: number) => Math.min(5, Math.max(1, Math.round(Number.isFinite(n) ? n : 1)))

export const riskScore = (likelihood: number, impact: number) => clampScore(likelihood) * clampScore(impact)

export function safeUrl(raw: string): string | null {
  try {
    const u = new URL(raw)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}

export const CODE_STATUS_LABELS: Record<CodeCheckStatus, string> = {
  verified: '공식 코드표 확인',
  notFound: '코드표에 없음',
  unverified: '미검증',
  formatOk: '형식만 확인됨',
  formatError: '형식 오류',
}

export function codeStatus(result: SectionResult<'ksic' | 'ipc'>, code: string) {
  const check = result.codeChecks?.find((c) => c.code === code)
  return { status: check?.status ?? 'unverified', officialName: check?.officialName ?? null } as const
}

export const KSIC_LOOKUP_URL = 'https://kssc.mods.go.kr:8443'
export const IPC_LOOKUP_URL = 'https://ipcpub.wipo.int'

export const TREND_STAGES = ['연구', '실증', '상용화'] as const

export type Row = { label: string; sourceIds: string[] }

export function rowsOf(result: SectionResult): Row[] {
  switch (result.id) {
    case 'market': return result.data.estimates.map((r) => ({ label: r.publisher, sourceIds: r.sourceIds }))
    case 'competitors': return result.data.companies.map((r) => ({ label: r.name, sourceIds: r.sourceIds }))
    case 'products': return result.data.items.map((r) => ({ label: r.name, sourceIds: r.sourceIds }))
    case 'ksic': return result.data.codes.map((r) => ({ label: r.code, sourceIds: r.sourceIds }))
    case 'ipc': return result.data.codes.map((r) => ({ label: r.code, sourceIds: r.sourceIds }))
    case 'trends': return result.data.items.map((r) => ({ label: r.theme, sourceIds: r.sourceIds }))
    case 'supplyChain': return result.data.risks.map((r) => ({ label: r.item, sourceIds: r.sourceIds }))
    case 'applications': return result.data.fields.map((r) => ({ label: r.name, sourceIds: r.sourceIds }))
  }
}
