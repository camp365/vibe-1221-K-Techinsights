import { createHash, timingSafeEqual } from 'node:crypto'
import { HTTPError, readBody, type H3Event } from 'nitro/h3'
import {
  APIConnectionTimeoutError, APIError, APIUserAbortError, AuthenticationError,
  OpenAIError, PermissionDeniedError, RateLimitError,
} from 'openai'
import type { z } from 'zod'
import { ERROR_MESSAGES } from '../../shared/format.ts'
import { INPUT_FIELD_LABELS } from '../../shared/schema.ts'
import { DEFAULT_MODEL, EmptyResultError } from './research.ts'

export function serverConfig() {
  return {
    hasApiKey: Boolean(process.env.OPENAI_API_KEY),
    model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
    mock: process.env.MOCK_MODE === 'true',
  }
}

export const isDeployed = () => process.env.VERCEL === '1' || process.env.NODE_ENV === 'production'

const httpError = (status: keyof typeof ERROR_MESSAGES, detail?: string) =>
  new HTTPError({ status, message: ERROR_MESSAGES[status], data: detail && !isDeployed() ? { detail } : undefined })

const digest = (s: string) => createHash('sha256').update(s, 'utf8').digest()

export function verifyAccessCode(header: string | null | undefined) {
  const expected = process.env.APP_ACCESS_CODE ?? ''
  if (!expected) {
    if (isDeployed()) throw httpError(503, 'APP_ACCESS_CODE is not set')
    return
  }
  let given = header ?? ''
  try {
    given = decodeURIComponent(given)
  } catch {
    // keep raw header value
  }
  if (!timingSafeEqual(digest(given), digest(expected))) throw httpError(401)
}

export const checkAccess = (event: H3Event) => verifyAccessCode(event.req.headers.get('x-access-code'))

export function requireApiKey() {
  if (!process.env.OPENAI_API_KEY) throw httpError(503, 'OPENAI_API_KEY is not set')
}

const fieldLabel = (path: PropertyKey[]) => {
  const key = path[0] === 'input' ? path[1] : path[0]
  if (key === 'sectionId') return '조사 항목 ID'
  return INPUT_FIELD_LABELS[key as keyof typeof INPUT_FIELD_LABELS] ?? String(key ?? '요청')
}

export function formatIssues(issues: z.core.$ZodIssue[]) {
  return issues.map((i) => `${fieldLabel(i.path)}: ${i.message}`).join(' / ')
}

export async function parseBody<S extends z.ZodType>(event: H3Event, schema: S): Promise<z.infer<S>> {
  let body: unknown
  try {
    body = await readBody(event)
  } catch {
    throw new HTTPError({ status: 400, message: '요청 본문이 올바른 JSON 형식이 아닙니다.' })
  }
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw new HTTPError({ status: 400, message: `입력값을 확인해 주세요. ${formatIssues(parsed.error.issues)}` })
  }
  return parsed.data
}

export const redact = (s: string) => s.replace(/sk-[A-Za-z0-9_*\-.]{4,}/g, 'sk-***')

function describe(e: unknown) {
  if (e instanceof APIError) return redact(`${e.constructor.name} ${e.status ?? ''}: ${e.message}`)
  if (e instanceof Error) return redact(`${e.name}: ${e.message}`)
  return 'unknown error'
}

export function toHttpError(e: unknown, context: string): HTTPError {
  if (HTTPError.isError(e)) return e as HTTPError
  const detail = describe(e)
  console.error(`[${context}] ${detail}`)
  if (e instanceof APIConnectionTimeoutError || e instanceof APIUserAbortError) return httpError(504, detail)
  if (e instanceof RateLimitError) return httpError(429, detail)
  if (e instanceof AuthenticationError || e instanceof PermissionDeniedError) return httpError(503, detail)
  if (e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError')) return httpError(504, detail)
  if (e instanceof OpenAIError || e instanceof EmptyResultError || e instanceof SyntaxError || (e instanceof Error && e.name === 'ZodError')) {
    return httpError(502, detail)
  }
  return new HTTPError({ status: 500, message: '서버 내부 오류가 발생했습니다.', data: isDeployed() ? undefined : { detail } })
}
