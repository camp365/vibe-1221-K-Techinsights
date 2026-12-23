import { defineHandler } from 'nitro/h3'
import { sectionRequestSchema, type SectionResult } from '../../../shared/schema.ts'
import { sanitizeSection } from '../../../shared/verify.ts'
import { verifyCodes } from '../../lib/codes.ts'
import { checkAccess, parseBody, requireApiKey, serverConfig, toHttpError } from '../../lib/guard.ts'
import { buildSectionPrompts } from '../../lib/prompts.ts'
import { runSection } from '../../lib/research.ts'
import { mockDelay, mockSection } from '../../mocks/index.ts'

const finalize = (r: SectionResult) => verifyCodes(sanitizeSection(r))

export default defineHandler(async (event): Promise<SectionResult> => {
  checkAccess(event)
  const { sectionId, input } = await parseBody(event, sectionRequestSchema)

  if (serverConfig().mock) {
    await mockDelay()
    return { ...finalize(mockSection(sectionId)), language: 'ko' } as SectionResult
  }

  requireApiKey()
  try {
    const { data, sources, model } = await runSection(sectionId, buildSectionPrompts(sectionId, input))
    return finalize({
      id: sectionId, data, sources, model, generatedAt: new Date().toISOString(), isMock: false, language: input.language ?? 'ko',
    } as SectionResult)
  } catch (e) {
    throw toHttpError(e, `section:${sectionId}`)
  }
})
