import { defineHandler, HTTPError } from 'nitro/h3'
import { SECTION_LABELS, insightsRequestSchema, sectionSchemas, type InsightsResult } from '../../../shared/schema.ts'
import { keepKnownEvidence } from '../../../shared/verify.ts'
import { checkAccess, parseBody, requireApiKey, serverConfig, toHttpError } from '../../lib/guard.ts'
import { buildInsightPrompt } from '../../lib/prompts.ts'
import { runInsights } from '../../lib/research.ts'
import { mockDelay, mockInsights } from '../../mocks/index.ts'

export default defineHandler(async (event): Promise<InsightsResult> => {
  checkAccess(event)
  const body = await parseBody(event, insightsRequestSchema)

  const sections = body.sections.map((s) => {
    const parsed = sectionSchemas[s.id].safeParse(s.data)
    if (!parsed.success) {
      throw new HTTPError({ status: 400, message: `${SECTION_LABELS[s.id]} 조사 결과의 형식이 올바르지 않습니다. 이 항목을 다시 조사해 주세요.` })
    }
    return { id: s.id, data: parsed.data }
  })

  if (serverConfig().mock) {
    await mockDelay()
    return { ...mockInsights(), language: 'ko' }
  }

  requireApiKey()
  try {
    const language = body.language ?? body.input.language ?? 'ko'
    const { data, model } = await runInsights(buildInsightPrompt(body.input, sections, body.failed, language))
    const known = new Set(sections.map((s) => s.id))
    return { data: keepKnownEvidence(data, known), model, generatedAt: new Date().toISOString(), isMock: false, language }
  } catch (e) {
    throw toHttpError(e, 'insights')
  }
})
