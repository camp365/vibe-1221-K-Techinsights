import { analysisInputSchema, parseInsightsResult, parseSectionResult } from '../../shared/schema.ts'
import type { Analysis, InsightState } from '../hooks/useAnalysis.ts'

export const STORAGE_KEY = 'krnd.analysis.v1'
export const HISTORY_KEY = 'krnd.history.v1'
export const HISTORY_LIMIT = 20
export const INTERRUPTED_MESSAGE = '새로고침으로 조사가 중단되었습니다. 다시 시도해 주세요.'
export const UNREADABLE_MESSAGE = '저장된 결과를 읽지 못했습니다. 다시 시도해 주세요.'

type Saved = Partial<Omit<Analysis, 'sections' | 'insights'>> & {
  sections?: Record<string, { status?: string; result?: unknown; error?: string; startedAt?: number; finishedAt?: number } | undefined>
  insights?: { status?: string; result?: unknown; error?: string }
}

export function newAnalysisId() {
  try {
    return crypto.randomUUID()
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  }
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
  return restoreSaved(saved)
}

function restoreSaved(saved: Saved): Analysis | null {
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
  const id = typeof saved.id === 'string' && saved.id ? saved.id : `legacy-${createdAt}`
  return { id, input, sections, insights, createdAt, stopped: Boolean(saved.stopped) || interrupted }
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

// Newest first. Unreadable entries are skipped so one broken entry does not hide the rest.
export function restoreHistory(raw: string | null): Analysis[] {
  if (!raw) return []
  let list: unknown
  try {
    list = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(list)) return []
  const seen = new Set<string>()
  const out: Analysis[] = []
  for (const item of list) {
    const a = restoreSaved(item as Saved)
    if (!a || seen.has(a.id)) continue
    seen.add(a.id)
    out.push(a)
  }
  return out.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, HISTORY_LIMIT)
}

export function loadHistory(): Analysis[] {
  try {
    return restoreHistory(localStorage.getItem(HISTORY_KEY))
  } catch {
    return []
  }
}

export const SWITCHED_MESSAGE = '다른 분석을 열어 조사가 중단되었습니다. 다시 시도해 주세요.'

// Queued or running sections become retryable errors, used when leaving an analysis that is still running.
export function settleInterrupted(a: Analysis, message = SWITCHED_MESSAGE): Analysis {
  let changed = false
  const sections = { ...a.sections }
  for (const [id, s] of Object.entries(sections) as [keyof typeof sections, Analysis['sections'][keyof typeof sections]][]) {
    if (s && (s.status === 'queued' || s.status === 'running')) {
      sections[id] = { ...s, status: 'error', error: message, finishedAt: Date.now() }
      changed = true
    }
  }
  if (!changed) return a
  return { ...a, sections, stopped: true, insights: a.insights.status === 'running' ? { status: 'idle' } : a.insights }
}

// Adds or replaces the entry with the same id, keeps the newest HISTORY_LIMIT entries.
export function upsertHistory(list: Analysis[], a: Analysis): Analysis[] {
  return [a, ...list.filter((x) => x.id !== a.id)]
    .sort((x, y) => Date.parse(y.createdAt) - Date.parse(x.createdAt))
    .slice(0, HISTORY_LIMIT)
}

export function saveHistory(list: Analysis[]) {
  let items = list
  while (items.length > 0) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(items))
      return items
    } catch {
      // quota exceeded: drop the oldest entry and retry
      items = items.slice(0, -1)
    }
  }
  try {
    localStorage.removeItem(HISTORY_KEY)
  } catch {
    // localStorage unavailable
  }
  return []
}
