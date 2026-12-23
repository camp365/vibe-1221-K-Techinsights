import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockSection } from '../../server/mocks/index.ts'
import { ERROR_MESSAGES } from '../../shared/format.ts'
import type { AnalysisInput } from '../../shared/schema.ts'
import { analyzeSection, errorMessage } from './api.ts'

const input: AnalysisInput = {
  topic: '산업용 AIoT 진동 센서', description: '', applicationField: '', competitors: '', region: '글로벌', language: 'ko', sections: ['market'],
}

const reply = (status: number, body: unknown, raw = false) =>
  vi.fn(async () => new Response(raw ? String(body) : JSON.stringify(body), { status }))

async function messageFor(fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal('fetch', fetchMock)
  try {
    await analyzeSection('market', input)
    return null
  } catch (e) {
    return errorMessage(e)
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('API error messages', () => {
  it('shows the server message, with detail when present', async () => {
    expect(await messageFor(reply(401, { status: 401, message: ERROR_MESSAGES[401] }))).toBe(ERROR_MESSAGES[401])
    expect(await messageFor(reply(400, { message: '기술·제품명: 2자 이상 입력해 주세요.' }))).toBe('기술·제품명: 2자 이상 입력해 주세요.')
    expect(await messageFor(reply(503, { message: ERROR_MESSAGES[503], data: { detail: 'AuthenticationError 401' } })))
      .toBe(`${ERROR_MESSAGES[503]} (상세: AuthenticationError 401)`)
  })

  it('falls back to the table message when the body is not JSON (e.g. platform timeout page)', async () => {
    expect(await messageFor(reply(504, '<html>Gateway Timeout</html>', true))).toBe(ERROR_MESSAGES[504])
    expect(await messageFor(reply(429, '', true))).toBe(ERROR_MESSAGES[429])
    expect(await messageFor(reply(418, '', true))).toBe('요청을 처리하지 못했습니다. (HTTP 418)')
  })

  it('reports network failures and malformed success responses', async () => {
    expect(await messageFor(vi.fn(async () => { throw new TypeError('Failed to fetch') }))).toBe('서버에 연결하지 못했습니다. 네트워크 상태를 확인해 주세요.')
    expect(await messageFor(reply(200, { id: 'market', data: {} }))).toBe(ERROR_MESSAGES[502])
  })

  it('accepts a valid section result', async () => {
    vi.stubGlobal('fetch', reply(200, mockSection('market')))
    await expect(analyzeSection('market', input)).resolves.toMatchObject({ id: 'market', isMock: true })
  })

  it('sends the access code URL-encoded in the x-access-code header', async () => {
    const store = new Map([['krnd.accessCode', '연구소 2026']])
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => store.get(k) ?? null })
    const fetchMock = reply(200, mockSection('market'))
    vi.stubGlobal('fetch', fetchMock)
    await analyzeSection('market', input)
    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1]
    expect((init.headers as Record<string, string>)['x-access-code']).toBe(encodeURIComponent('연구소 2026'))
  })
})
