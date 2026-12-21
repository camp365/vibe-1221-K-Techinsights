import { describe, expect, it } from 'vitest'
import { mockInsights, mockSection } from '../../server/mocks/index.ts'
import type { AnalysisInput } from '../../shared/schema.ts'
import type { Analysis } from '../hooks/useAnalysis.ts'
import { INTERRUPTED_MESSAGE, UNREADABLE_MESSAGE, restoreAnalysis } from './persist.ts'

const input: AnalysisInput = {
  topic: '산업용 AIoT 진동 센서', description: '', applicationField: '', competitors: '', region: '글로벌',
  sections: ['market', 'competitors', 'products'],
}

const saved = (over: Partial<Analysis> = {}): Analysis => ({
  input,
  sections: {
    market: { status: 'done', result: mockSection('market'), startedAt: 1, finishedAt: 2 },
    competitors: { status: 'done', result: mockSection('competitors') },
    products: { status: 'done', result: mockSection('products') },
  },
  insights: { status: 'done', result: mockInsights() },
  createdAt: '2026-12-21T10:00:00.000Z',
  stopped: false,
  ...over,
})

describe('restoreAnalysis', () => {
  it('restores a finished analysis as is', () => {
    const a = restoreAnalysis(JSON.stringify(saved()))!
    expect(a.stopped).toBe(false)
    expect(a.sections.market?.status).toBe('done')
    expect(a.sections.market?.result?.id).toBe('market')
    expect(a.insights.status).toBe('done')
    expect(a.createdAt).toBe('2026-12-21T10:00:00.000Z')
  })

  it('turns queued and running sections into retryable errors and marks the run stopped', () => {
    const a = restoreAnalysis(JSON.stringify(saved({
      sections: {
        market: { status: 'done', result: mockSection('market') },
        competitors: { status: 'running', startedAt: 1 },
        products: { status: 'queued' },
      },
      insights: { status: 'idle' },
    })))!
    expect(a.sections.competitors).toEqual({ status: 'error', error: INTERRUPTED_MESSAGE })
    expect(a.sections.products).toEqual({ status: 'error', error: INTERRUPTED_MESSAGE })
    expect(a.stopped).toBe(true)
  })

  it('keeps error messages and resets an in-flight insight request to idle', () => {
    const a = restoreAnalysis(JSON.stringify(saved({
      sections: { ...saved().sections, products: { status: 'error', error: '조사 시간이 초과되었습니다.' } },
      insights: { status: 'running' },
    })))!
    expect(a.sections.products?.error).toBe('조사 시간이 초과되었습니다.')
    expect(a.insights).toEqual({ status: 'idle' })
  })

  it('marks only the unreadable section as failed', () => {
    const broken = { ...mockSection('competitors'), data: { summary: 1 } }
    const raw = JSON.stringify({ ...saved(), sections: { ...saved().sections, competitors: { status: 'done', result: broken } } })
    const a = restoreAnalysis(raw)!
    expect(a.sections.market?.status).toBe('done')
    expect(a.sections.competitors).toEqual({ status: 'error', error: UNREADABLE_MESSAGE })
  })

  it('returns null for empty, broken or invalid data', () => {
    expect(restoreAnalysis(null)).toBeNull()
    expect(restoreAnalysis('{not json')).toBeNull()
    expect(restoreAnalysis('null')).toBeNull()
    expect(restoreAnalysis(JSON.stringify({ ...saved(), input: { ...input, topic: '' } }))).toBeNull()
  })
})
