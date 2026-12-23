import { describe, expect, it } from 'vitest'
import { mockInsights, mockSection } from '../../server/mocks/index.ts'
import type { AnalysisInput } from '../../shared/schema.ts'
import type { Analysis } from '../hooks/useAnalysis.ts'
import {
  HISTORY_LIMIT, INTERRUPTED_MESSAGE, SWITCHED_MESSAGE, UNREADABLE_MESSAGE,
  restoreAnalysis, restoreHistory, settleInterrupted, upsertHistory,
} from './persist.ts'

const input: AnalysisInput = {
  topic: '산업용 AIoT 진동 센서', description: '', applicationField: '', competitors: '', region: '글로벌', language: 'ko',
  sections: ['market', 'competitors', 'products'],
}

const saved = (over: Partial<Analysis> = {}): Analysis => ({
  id: 'a1',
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

describe('history', () => {
  const entry = (id: string, createdAt: string) => saved({ id, createdAt })

  it('restores entries newest first and skips broken ones and duplicate ids', () => {
    const raw = JSON.stringify([
      entry('old', '2026-12-20T00:00:00.000Z'),
      { id: 'broken', input: { topic: '' } },
      entry('new', '2026-12-22T00:00:00.000Z'),
      entry('old', '2026-12-20T00:00:00.000Z'),
    ])
    expect(restoreHistory(raw).map((a) => a.id)).toEqual(['new', 'old'])
  })

  it('returns an empty list for missing or invalid data', () => {
    expect(restoreHistory(null)).toEqual([])
    expect(restoreHistory('{bad')).toEqual([])
    expect(restoreHistory('{"a":1}')).toEqual([])
  })

  it('keeps at most the limit', () => {
    const list = Array.from({ length: HISTORY_LIMIT + 5 }, (_, i) =>
      entry(`e${i}`, new Date(Date.UTC(2026, 0, 1 + i)).toISOString()))
    expect(restoreHistory(JSON.stringify(list))).toHaveLength(HISTORY_LIMIT)
    expect(upsertHistory(list, entry('latest', '2027-01-01T00:00:00.000Z'))).toHaveLength(HISTORY_LIMIT)
  })

  it('replaces an entry with the same id instead of adding a duplicate', () => {
    const list = [entry('a', '2026-12-20T00:00:00.000Z'), entry('b', '2026-12-21T00:00:00.000Z')]
    const updated = { ...entry('a', '2026-12-20T00:00:00.000Z'), stopped: true }
    const out = upsertHistory(list, updated)
    expect(out.map((a) => a.id)).toEqual(['b', 'a'])
    expect(out.find((a) => a.id === 'a')?.stopped).toBe(true)
  })

  it('turns queued or running sections into retryable errors when leaving an analysis', () => {
    const a = settleInterrupted(saved({
      sections: {
        market: { status: 'done', result: mockSection('market') },
        competitors: { status: 'running' },
        products: { status: 'queued' },
      },
      insights: { status: 'running' },
    }))
    expect(a.sections.market?.status).toBe('done')
    expect(a.sections.competitors).toMatchObject({ status: 'error', error: SWITCHED_MESSAGE })
    expect(a.sections.products).toMatchObject({ status: 'error', error: SWITCHED_MESSAGE })
    expect(a.insights).toEqual({ status: 'idle' })
    expect(a.stopped).toBe(true)
    const finished = saved()
    expect(settleInterrupted(finished)).toBe(finished)
  })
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

  it('gives analyses saved before history existed a stable id', () => {
    const { id: _id, ...legacy } = saved()
    expect(restoreAnalysis(JSON.stringify(legacy))?.id).toBe('legacy-2026-12-21T10:00:00.000Z')
    expect(restoreAnalysis(JSON.stringify(saved()))?.id).toBe('a1')
  })

  it('returns null for empty, broken or invalid data', () => {
    expect(restoreAnalysis(null)).toBeNull()
    expect(restoreAnalysis('{not json')).toBeNull()
    expect(restoreAnalysis('null')).toBeNull()
    expect(restoreAnalysis(JSON.stringify({ ...saved(), input: { ...input, topic: '' } }))).toBeNull()
  })
})
