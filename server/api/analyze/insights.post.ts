import { defineHandler, HTTPError } from 'nitro/h3'
import { insightsRequestSchema, type InsightsResult } from '../../../shared/schema.ts'
import { parseBody, serverConfig } from '../../lib/guard.ts'
import { mockDelay, mockInsights } from '../../mocks/index.ts'

export default defineHandler(async (event): Promise<InsightsResult> => {
  await parseBody(event, insightsRequestSchema)

  if (serverConfig().mock) {
    await mockDelay()
    return mockInsights()
  }

  throw new HTTPError({ status: 503, message: '인사이트 생성 기능은 아직 연결되지 않았습니다. 서버 환경변수 MOCK_MODE=true를 확인해 주세요.' })
})
