import { ERROR_MESSAGES } from '../../shared/format.ts'
import {
  parseInsightsResult, parseSectionResult,
  type AnalysisInput, type CodeCheck, type HealthResponse, type InsightsRequest, type InsightsResult,
  type SectionId, type SectionResult, type Source, type TranslationRequest,
} from '../../shared/schema.ts'

const ACCESS_CODE_KEY = 'krnd.accessCode'

export function getAccessCode() {
  try {
    return sessionStorage.getItem(ACCESS_CODE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function setAccessCode(code: string) {
  try {
    if (code) sessionStorage.setItem(ACCESS_CODE_KEY, code)
    else sessionStorage.removeItem(ACCESS_CODE_KEY)
  } catch {
    // sessionStorage unavailable (private mode etc.)
  }
}

const STATUS_MESSAGES: Record<number, string> = ERROR_MESSAGES

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function postJson(path: string, body: unknown, signal?: AbortSignal): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-access-code': encodeURIComponent(getAccessCode()) },
      body: JSON.stringify(body),
      signal,
    })
  } catch (e) {
    if (signal?.aborted) throw e
    throw new ApiError(0, '서버에 연결하지 못했습니다. 네트워크 상태를 확인해 주세요.')
  }
  const payload: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const p = payload as { message?: unknown; data?: { detail?: unknown } } | null
    const serverMessage = typeof p?.message === 'string' ? p.message : null
    const detail = typeof p?.data?.detail === 'string' ? p.data.detail : null
    const message = serverMessage || STATUS_MESSAGES[res.status] || `요청을 처리하지 못했습니다. (HTTP ${res.status})`
    throw new ApiError(res.status, detail ? `${message} (상세: ${detail})` : message)
  }
  return payload
}

export async function analyzeSection(sectionId: SectionId, input: AnalysisInput, signal?: AbortSignal): Promise<SectionResult> {
  const raw = await postJson('/api/analyze/section', { sectionId, input }, signal)
  try {
    return parseSectionResult(raw)
  } catch {
    throw new ApiError(502, STATUS_MESSAGES[502])
  }
}

export async function requestInsights(body: InsightsRequest, signal?: AbortSignal): Promise<InsightsResult> {
  const raw = await postJson('/api/analyze/insights', body, signal)
  try {
    return parseInsightsResult(raw)
  } catch {
    throw new ApiError(502, STATUS_MESSAGES[502])
  }
}

export type TranslationResponse = {
  data: unknown
  sources: Source[]
  codeChecks: CodeCheck[] | null
}

export async function requestTranslation(body: TranslationRequest, signal?: AbortSignal): Promise<TranslationResponse> {
  const raw = await postJson('/api/translate', body, signal)
  const p = raw as Partial<TranslationResponse> | null
  if (!p || typeof p !== 'object' || p.data == null || !Array.isArray(p.sources)) {
    throw new ApiError(502, STATUS_MESSAGES[502])
  }
  return { data: p.data, sources: p.sources, codeChecks: p.codeChecks ?? null }
}

export async function fetchHealth(): Promise<HealthResponse | null> {
  try {
    const res = await fetch('/api/health')
    return res.ok ? ((await res.json()) as HealthResponse) : null
  } catch {
    return null
  }
}

export const errorMessage = (e: unknown) =>
  e instanceof ApiError ? e.message : '알 수 없는 오류가 발생했습니다. 다시 시도해 주세요.'
