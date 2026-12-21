import { defineHandler } from 'nitro/h3'
import type { HealthResponse } from '../../shared/schema.ts'
import { ksicTable } from '../lib/codes.ts'
import { serverConfig } from '../lib/guard.ts'

export default defineHandler((): HealthResponse => {
  const { hasApiKey, model, mock } = serverConfig()
  return { ok: true, hasApiKey, model, mock, ksicCount: ksicTable.length }
})
