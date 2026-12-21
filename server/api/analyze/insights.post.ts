import { defineHandler, HTTPError } from 'nitro/h3'
import { insightsRequestSchema, type InsightsResult } from '../../../shared/schema.ts'
import { checkAccess, parseBody, requireApiKey, serverConfig } from '../../lib/guard.ts'
import { mockDelay, mockInsights } from '../../mocks/index.ts'

export default defineHandler(async (event): Promise<InsightsResult> => {
  checkAccess(event)
  await parseBody(event, insightsRequestSchema)

  if (serverConfig().mock) {
    await mockDelay()
    return mockInsights()
  }

  requireApiKey()
  throw new HTTPError({ status: 503, message: '인사이트 생성은 3단계에서 연결됩니다. 지금은 샘플 모드에서만 동작합니다.' })
})
