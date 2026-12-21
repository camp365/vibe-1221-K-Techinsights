import { defineHandler, HTTPError } from 'nitro/h3'
import { sectionRequestSchema, type SectionId, type SectionResult } from '../../../shared/schema.ts'
import { checkAccess, parseBody, requireApiKey, serverConfig, toHttpError } from '../../lib/guard.ts'
import { buildSectionPrompts } from '../../lib/prompts.ts'
import { runSection } from '../../lib/research.ts'
import { mockDelay, mockSection } from '../../mocks/index.ts'

const LIVE_SECTIONS: readonly SectionId[] = ['market']

export default defineHandler(async (event): Promise<SectionResult> => {
  checkAccess(event)
  const { sectionId, input } = await parseBody(event, sectionRequestSchema)

  if (serverConfig().mock) {
    await mockDelay()
    return mockSection(sectionId)
  }

  requireApiKey()
  if (!LIVE_SECTIONS.includes(sectionId)) {
    throw new HTTPError({ status: 503, message: '이 항목의 실제 조사는 아직 열려 있지 않습니다. 현재는 글로벌 시장 규모만 실제로 조사합니다.' })
  }

  try {
    const { data, sources, model } = await runSection(sectionId, buildSectionPrompts(sectionId, input))
    return { id: sectionId, data, sources, model, generatedAt: new Date().toISOString(), isMock: false } as SectionResult
  } catch (e) {
    throw toHttpError(e, `section:${sectionId}`)
  }
})
