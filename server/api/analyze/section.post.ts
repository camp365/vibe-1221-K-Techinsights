import { defineHandler, HTTPError } from 'nitro/h3'
import { sectionRequestSchema, type SectionResult } from '../../../shared/schema.ts'
import { parseBody, serverConfig } from '../../lib/guard.ts'
import { mockDelay, mockSection } from '../../mocks/index.ts'

export default defineHandler(async (event): Promise<SectionResult> => {
  const { sectionId } = await parseBody(event, sectionRequestSchema)

  if (serverConfig().mock) {
    await mockDelay()
    return mockSection(sectionId)
  }

  throw new HTTPError({ status: 503, message: '실제 조사 기능은 아직 연결되지 않았습니다. 서버 환경변수 MOCK_MODE=true를 확인해 주세요.' })
})
