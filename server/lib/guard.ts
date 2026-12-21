import { HTTPError, readBody, type H3Event } from 'nitro/h3'
import type { z } from 'zod'
import { INPUT_FIELD_LABELS } from '../../shared/schema.ts'

export const DEFAULT_MODEL = 'gpt-6-luna'

export function serverConfig() {
  return {
    hasApiKey: Boolean(process.env.OPENAI_API_KEY),
    model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
    mock: process.env.MOCK_MODE === 'true',
  }
}

const fieldLabel = (path: PropertyKey[]) => {
  const key = path[0] === 'input' ? path[1] : path[0]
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
