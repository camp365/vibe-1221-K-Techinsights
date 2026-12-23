import { defineHandler, HTTPError } from 'nitro/h3'
import { insightsSchema, sectionSchemas, translationRequestSchema } from '../../shared/schema.ts'
import { checkAccess, parseBody, requireApiKey, toHttpError } from '../lib/guard.ts'
import { translateContent } from '../lib/translate.ts'

export default defineHandler(async (event) => {
  checkAccess(event)
  const body = await parseBody(event, translationRequestSchema)

  const schema = body.kind === 'insights' ? insightsSchema : sectionSchemas[body.kind]
  const parsed = schema.safeParse(body.data)
  if (!parsed.success) {
    throw new HTTPError({ status: 400, message: '조사 결과의 형식이 올바르지 않습니다. 이 항목을 다시 조사해 주세요.' })
  }

  requireApiKey()
  try {
    return await translateContent(body.kind, body.target, {
      data: parsed.data,
      sources: body.sources ?? [],
      codeChecks: body.codeChecks,
    })
  } catch (e) {
    throw toHttpError(e, `translate:${body.kind}`)
  }
})
