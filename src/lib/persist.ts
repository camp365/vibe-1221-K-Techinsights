import { analysisInputSchema, parseInsightsResult, parseSectionResult } from '../../shared/schema.ts'
import type { Analysis, InsightState } from '../hooks/useAnalysis.ts'

export const STORAGE_KEY = 'krnd.analysis.v1'
export const INTERRUPTED_MESSAGE = '새로고침으로 조사가 중단되었습니다. 다시 시도해 주세요.'
export const UNREADABLE_MESSAGE = '저장된 결과를 읽지 못했습니다. 다시 시도해 주세요.'

type Saved = Partial<Omit<Analysis, 'sections' | 'insights'>> & {
  sections?: Record<string, { status?: string; result?: unknown; error?: string; startedAt?: number; finishedAt?: number } | undefined>
  insights?: { status?: string; result?: unknown; error?: string }
}

// Sections that were queued or running when the page was closed become errors so they can be retried.
export function restoreAnalysis(raw: string | null): Analysis | null {
  if (!raw) return null
  let saved: Saved
  try {
    saved = JSON.parse(raw) as Saved
  } catch {
    return null
  }
  const parsedInput = analysisInputSchema.safeParse(saved?.input)
  if (!parsedInput.success) return null
  const input = parsedInput.data

  let interrupted = false
  const sections: Analysis['sections'] = {}
  for (const id of input.sections) {
    const s = saved.sections?.[id]
    if (s?.status === 'done' && s.result) {
      try {
        sections[id] = { status: 'done', result: parseSectionResult(s.result), startedAt: s.startedAt, finishedAt: s.finishedAt }
      } catch {
        sections[id] = { status: 'error', error: UNREADABLE_MESSAGE }
      }
    } else if (s?.status === 'error') {
      sections[id] = { status: 'error', error: s.error ?? INTERRUPTED_MESSAGE, startedAt: s.startedAt, finishedAt: s.finishedAt }
    } else {
      interrupted = true
      sections[id] = { status: 'error', error: INTERRUPTED_MESSAGE }
    }
  }

  let insights: InsightState = { status: 'idle' }
  if (saved.insights?.status === 'done' && saved.insights.result) {
    try {
      insights = { status: 'done', result: parseInsightsResult(saved.insights.result) }
    } catch {
      insights = { status: 'idle' }
    }
  } else if (saved.insights?.status === 'error') {
    insights = { status: 'error', error: saved.insights.error ?? UNREADABLE_MESSAGE }
  }

  const createdAt = typeof saved.createdAt === 'string' && !Number.isNaN(Date.parse(saved.createdAt))
    ? saved.createdAt
    : new Date().toISOString()
  return { input, sections, insights, createdAt, stopped: Boolean(saved.stopped) || interrupted }
}

export function loadAnalysis(): Analysis | null {
  try {
    return restoreAnalysis(localStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}

export function saveAnalysis(a: Analysis | null) {
  try {
    if (a) localStorage.setItem(STORAGE_KEY, JSON.stringify(a))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // localStorage unavailable or quota exceeded
  }
}
