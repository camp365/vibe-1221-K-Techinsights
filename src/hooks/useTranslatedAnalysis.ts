import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LANGUAGES, type Language } from '../../shared/language.ts'
import {
  insightsSchema, parseInsightsResult, parseSectionResult, sectionSchemas,
  type InsightsResult, type SectionId, type SectionResult,
} from '../../shared/schema.ts'
import { errorMessage, requestTranslation } from '../lib/api.ts'
import type { Analysis } from './useAnalysis.ts'
import type { TranslationState } from '../screens/ResultScreen.tsx'
import type { Screen } from '../components/Stepper.tsx'

function looksLikeWrongJapanese(value: unknown): boolean {
  const texts: string[] = []
  const walk = (v: unknown, key = '') => {
    if (['sourceIds', 'stage', 'horizon', 'evidence', 'code', 'url', 'id'].includes(key)) return
    if (typeof v === 'string') texts.push(v)
    else if (Array.isArray(v)) v.forEach((x) => walk(x, key))
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k))
  }
  walk(value)
  return texts.some((s) => {
    if (/[们这为说与对时从该将并进还没]/u.test(s) && !/[\u3040-\u30ff]/u.test(s)) return true
    return (s.match(/[\u3400-\u9fff]/gu) ?? []).length >= 20 && !/[\u3040-\u30ff]/u.test(s)
  })
}

const CACHE_KEY = 'krnd.translations.v1'
const CACHE_LIMIT = 120
// HTTP/1.1 allows about 6 simultaneous connections to the same host.
const MAX_CONCURRENCY = 6
// Background translations leave connections available for the language currently displayed.
const MAX_BACKGROUND_CONCURRENCY = 2

type Cached = { data: unknown; sources: { id: string; url: string; title: string }[]; codeChecks: SectionResult['codeChecks'] | null }

type Entry =
  | { status: 'done'; value: Cached }
  | { status: 'running' }
  | { status: 'error'; error: string }

const memory = new Map<string, Cached>()

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36)
}

function loadCache() {
  if (memory.size > 0) return
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return
    const obj = JSON.parse(raw) as Record<string, Cached>
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith('ja:') && (looksLikeWrongJapanese(v.data) || looksLikeWrongJapanese(v.sources))) continue
      memory.set(k, v)
    }
  } catch {
    // ignore unreadable cache
  }
}

function saveCache() {
  const entries = [...memory.entries()].slice(-CACHE_LIMIT)
  while (entries.length > 0) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)))
      return
    } catch {
      entries.splice(0, Math.max(1, Math.floor(entries.length / 4)))
    }
  }
}

type Job = {
  key: string
  kind: SectionId | 'insights'
  target: Language
  data: unknown
  sources: SectionResult['sources']
  codeChecks?: SectionResult['codeChecks']
  background: boolean
}

type ItemStatus = { status: 'idle' | 'running' | 'error'; error?: string }

export type TranslationPriority = {
  screen: Screen
  active: SectionId | null
}

function sectionLanguage(result: { language?: Language }): Language {
  return result.language ?? 'ko'
}

function jobsFor(analysis: Analysis | null, target: Language, background: boolean): Job[] {
  const list: Job[] = []
  if (!analysis) return list
  for (const id of analysis.input.sections) {
    const state = analysis.sections[id]
    const result = state?.status === 'done' ? state.result : undefined
    if (!result || sectionLanguage(result) === target) continue
    const payload = JSON.stringify([result.data, result.sources, result.codeChecks ?? null])
    list.push({
      key: `${target}:${id}:${result.generatedAt}:${hash(payload)}`,
      kind: id,
      target,
      data: result.data,
      sources: result.sources,
      codeChecks: result.codeChecks,
      background,
    })
  }
  const insight = analysis.insights.status === 'done' ? analysis.insights.result : undefined
  if (insight && sectionLanguage(insight) !== target) {
    list.push({
      key: `${target}:insights:${insight.generatedAt}:${hash(JSON.stringify(insight.data))}`,
      kind: 'insights',
      target,
      data: insight.data,
      sources: [],
      background,
    })
  }
  return list
}

function priorityKind(priority: TranslationPriority): SectionId | 'insights' | null {
  if (priority.screen === 'insight') return 'insights'
  if (priority.screen === 'result') return priority.active
  return null
}

const preparedAnalyses = new WeakMap<Analysis, Map<string, { analysis: Analysis; translation: TranslationState }>>()

// Return the analysis in another language when every required translation is already cached.
export function cachedAnalysisFor(analysis: Analysis | null, language: Language): { analysis: Analysis; translation: TranslationState } | null {
  if (!analysis) return null
  loadCache()
  const jobs = jobsFor(analysis, language, true)
  const signature = `${language}|${jobs.map((job) => `${job.key}:${memory.has(job.key) ? 1 : 0}`).join(',')}`
  const saved = preparedAnalyses.get(analysis)?.get(signature)
  if (saved) return saved
  const prepared = buildCachedAnalysis(analysis, language, jobs)
  if (prepared) {
    const bySignature = preparedAnalyses.get(analysis) ?? new Map()
    bySignature.set(signature, prepared)
    preparedAnalyses.set(analysis, bySignature)
  }
  return prepared
}

function buildCachedAnalysis(analysis: Analysis, language: Language, jobs: Job[]): { analysis: Analysis; translation: TranslationState } | null {
  const sections = { ...analysis.sections }
  for (const job of jobs) {
    const cached = memory.get(job.key)
    if (!cached) return null
    try {
      if (job.kind === 'insights') continue
      const state = sections[job.kind]
      if (!state?.result) continue
      const result = parseSectionResult({
        ...state.result,
        data: cached.data,
        sources: cached.sources.length ? cached.sources : state.result.sources,
        codeChecks: cached.codeChecks ?? state.result.codeChecks,
        language,
      })
      sections[job.kind] = { ...state, result }
    } catch {
      return null
    }
  }
  let insights = analysis.insights
  const insightJob = jobs.find((job) => job.kind === 'insights')
  if (insightJob && insights.result) {
    const cached = memory.get(insightJob.key)
    if (!cached) return null
    try {
      insights = { ...insights, result: parseInsightsResult({ ...insights.result, data: cached.data, language }) }
    } catch {
      return null
    }
  }
  return {
    analysis: { ...analysis, sections, insights },
    translation: { status: 'idle', onRetry: () => {} },
  }
}

export function useTranslatedAnalysis(analysis: Analysis | null, language: Language, priority: TranslationPriority) {
  const [entries, setEntries] = useState<Record<string, Entry>>({})
  const entriesRef = useRef(entries)
  entriesRef.current = entries
  const running = useRef(new Map<string, Job>())
  const queue = useRef<Job[]>([])
  const failedBackground = useRef(new Set<string>())
  const [attempt, setAttempt] = useState(0)

  loadCache()

  const jobs = useMemo(() => jobsFor(analysis, language, false), [analysis, language])
  const prefetchJobs = useMemo(
    () => LANGUAGES.filter((target) => target !== language).flatMap((target) => jobsFor(analysis, target, true)),
    [analysis, language],
  )
  const preferred = priorityKind(priority)

  const setEntry = useCallback((key: string, entry: Entry | null) => {
    setEntries((prev) => {
      const next = { ...prev }
      if (entry) next[key] = entry
      else delete next[key]
      return next
    })
  }, [])

  const pump = useCallback(function pump() {
    while (running.current.size < MAX_CONCURRENCY && queue.current.length > 0) {
      const foregroundWaiting = queue.current.some((job) => !job.background)
      const backgroundRunning = [...running.current.values()].filter((job) => job.background).length
      let index = queue.current.findIndex((job) => !job.background)
      if (index < 0) {
        if (backgroundRunning >= MAX_BACKGROUND_CONCURRENCY) break
        index = 0
      } else if (foregroundWaiting && queue.current[index].background) {
        break
      }
      const job = queue.current.splice(index, 1)[0]
      if (running.current.has(job.key) || memory.has(job.key)) continue
      running.current.set(job.key, job)
      if (!job.background) setEntry(job.key, { status: 'running' })
      void requestTranslation({
        target: job.target,
        kind: job.kind,
        data: job.data,
        sources: job.sources,
        codeChecks: job.codeChecks,
      }).then((res) => {
        const value: Cached = job.kind === 'insights'
          ? { data: insightsSchema.parse(res.data), sources: [], codeChecks: null }
          : (() => {
              sectionSchemas[job.kind as SectionId].parse(res.data)
              return { data: res.data, sources: res.sources, codeChecks: res.codeChecks }
            })()
        memory.delete(job.key)
        memory.set(job.key, value)
        saveCache()
        setEntry(job.key, { status: 'done', value })
      }).catch((e: unknown) => {
        // A failed background translation is retried when the user selects that language.
        if (job.background) failedBackground.current.add(job.key)
        else setEntry(job.key, { status: 'error', error: errorMessage(e) })
      }).finally(() => {
        running.current.delete(job.key)
        pump()
      })
    }
  }, [setEntry])

  useEffect(() => {
    const enqueue = (job: Job) => {
      const queued = queue.current.find((item) => item.key === job.key)
      if (queued) {
        if (!job.background) queued.background = false
        return
      }
      const active = running.current.get(job.key)
      if (active) {
        if (!job.background) active.background = false
        if (!job.background && !entriesRef.current[job.key]) setEntry(job.key, { status: 'running' })
        return
      }
      queue.current.push(job)
    }

    for (const job of [...jobs, ...prefetchJobs]) {
      const current = entriesRef.current[job.key]
      if (current?.status === 'done' || current?.status === 'running' || current?.status === 'error') continue
      if (job.background && failedBackground.current.has(job.key)) continue
      if (!job.background) failedBackground.current.delete(job.key)
      const cached = memory.get(job.key)
      if (cached) {
        setEntry(job.key, { status: 'done', value: cached })
        continue
      }
      enqueue(job)
    }

    const rank = (job: Job) => {
      if (job.background) return 2
      if (preferred && job.kind === preferred) return 0
      return 1
    }
    queue.current.sort((a, b) => rank(a) - rank(b))
    pump()
  }, [jobs, prefetchJobs, preferred, attempt, pump, setEntry])

  const retry = useCallback(() => {
    setEntries((prev) => Object.fromEntries(Object.entries(prev).filter(([, e]) => e.status !== 'error')))
    setAttempt((n) => n + 1)
  }, [])

  const displayed = useMemo(() => {
    if (!analysis) return analysis
    const sections = { ...analysis.sections }
    let pending = false
    let failed: string | undefined
    const jobByKind = new Map(jobs.map((j) => [j.kind, j]))
    const byKind: Partial<Record<SectionId | 'insights', ItemStatus>> = {}

    for (const id of analysis.input.sections) {
      const job = jobByKind.get(id)
      const state = sections[id]
      if (!job || !state?.result) continue
      const entry = entries[job.key]
      const cached = entry?.status === 'done' ? entry.value : entry?.status === 'error' ? undefined : memory.get(job.key)
      if (cached) {
        try {
          const result = parseSectionResult({
            ...state.result,
            data: cached.data,
            sources: cached.sources.length ? cached.sources : state.result.sources,
            codeChecks: cached.codeChecks ?? state.result.codeChecks,
            language,
          })
          sections[id] = { ...state, result }
          byKind[id] = { status: 'idle' }
        } catch {
          pending = true
          byKind[id] = { status: 'running' }
        }
      } else if (entry?.status === 'error') {
        failed = entry.error
        byKind[id] = { status: 'error', error: entry.error }
      } else {
        pending = true
        byKind[id] = { status: 'running' }
      }
    }

    let insights = analysis.insights
    const insightJob = jobByKind.get('insights')
    if (insightJob && insights.result) {
      const entry = entries[insightJob.key]
      const insightCached = entry?.status === 'done' ? entry.value : entry?.status === 'error' ? undefined : memory.get(insightJob.key)
      if (insightCached) {
        try {
          const result: InsightsResult = parseInsightsResult({ ...insights.result, data: insightCached.data, language })
          insights = { ...insights, result }
          byKind.insights = { status: 'idle' }
        } catch {
          pending = true
          byKind.insights = { status: 'running' }
        }
      } else if (entry?.status === 'error') {
        failed = entry.error
        byKind.insights = { status: 'error', error: entry.error }
      } else {
        pending = true
        byKind.insights = { status: 'running' }
      }
    }

    const translation: TranslationState = {
      status: failed ? 'error' : pending ? 'running' : 'idle',
      error: failed,
      onRetry: retry,
      byKind,
    }
    return { analysis: { ...analysis, sections, insights }, translation }
  }, [analysis, entries, jobs, language, retry])

  const idle: TranslationState = { status: 'idle', onRetry: retry }
  if (!displayed) return { analysis: null, translation: idle }
  return displayed
}
