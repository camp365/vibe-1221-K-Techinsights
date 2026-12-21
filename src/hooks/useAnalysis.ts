import { useCallback, useEffect, useRef, useState } from 'react'
import {
  analysisInputSchema, parseInsightsResult, parseSectionResult,
  type AnalysisInput, type InsightsResult, type SectionId, type SectionResult,
} from '../../shared/schema.ts'
import { analyzeSection, errorMessage, requestInsights } from '../lib/api.ts'

export type SectionStatus = 'queued' | 'running' | 'done' | 'error'

export type SectionState = {
  status: SectionStatus
  result?: SectionResult
  error?: string
  startedAt?: number
  finishedAt?: number
}

export type InsightState = {
  status: 'idle' | 'running' | 'done' | 'error'
  result?: InsightsResult
  error?: string
}

export type Analysis = {
  input: AnalysisInput
  sections: Partial<Record<SectionId, SectionState>>
  insights: InsightState
  createdAt: string
  stopped: boolean
}

const STORAGE_KEY = 'krnd.analysis.v1'
const MAX_CONCURRENCY = 3
const STOPPED_MESSAGE = '분석을 중지했습니다.'
const INTERRUPTED_MESSAGE = '새로고침으로 조사가 중단되었습니다. 다시 시도해 주세요.'

function loadSaved(): Analysis | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const saved = JSON.parse(raw) as Analysis
    const input = analysisInputSchema.parse(saved.input)
    let interrupted = false
    const sections: Analysis['sections'] = {}
    for (const id of input.sections) {
      const s = saved.sections?.[id]
      if (s?.status === 'done' && s.result) {
        sections[id] = { ...s, result: parseSectionResult(s.result) }
      } else if (s?.status === 'error') {
        sections[id] = { status: 'error', error: s.error ?? INTERRUPTED_MESSAGE }
      } else {
        interrupted = true
        sections[id] = { status: 'error', error: INTERRUPTED_MESSAGE }
      }
    }
    const insights: InsightState = saved.insights?.status === 'done' && saved.insights.result
      ? { status: 'done', result: parseInsightsResult(saved.insights.result) }
      : saved.insights?.status === 'error'
        ? { status: 'error', error: saved.insights.error }
        : { status: 'idle' }
    return { input, sections, insights, createdAt: saved.createdAt, stopped: Boolean(saved.stopped) || interrupted }
  } catch {
    return null
  }
}

function save(a: Analysis | null) {
  try {
    if (a) localStorage.setItem(STORAGE_KEY, JSON.stringify(a))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // localStorage unavailable or quota exceeded
  }
}

export function useAnalysis() {
  const [analysis, setAnalysis] = useState<Analysis | null>(loadSaved)

  const runId = useRef(0)
  const inputRef = useRef<AnalysisInput | null>(analysis?.input ?? null)
  const queue = useRef<SectionId[]>([])
  const controllers = useRef(new Map<SectionId, AbortController>())
  const insightCtl = useRef<AbortController | null>(null)

  useEffect(() => save(analysis), [analysis])

  const patchSection = (id: SectionId, patch: Partial<SectionState>) =>
    setAnalysis((a) => a && { ...a, sections: { ...a.sections, [id]: { ...a.sections[id], ...patch } as SectionState } })

  const setInsights = (insights: InsightState) => setAnalysis((a) => a && { ...a, insights })

  function pump() {
    while (controllers.current.size < MAX_CONCURRENCY && queue.current.length > 0) {
      void runOne(queue.current.shift()!, runId.current)
    }
  }

  async function runOne(id: SectionId, run: number) {
    const input = inputRef.current
    if (!input) return
    const ctl = new AbortController()
    controllers.current.set(id, ctl)
    patchSection(id, { status: 'running', startedAt: Date.now(), finishedAt: undefined, error: undefined })
    try {
      const result = await analyzeSection(id, input, ctl.signal)
      if (run !== runId.current) return
      patchSection(id, { status: 'done', result, finishedAt: Date.now() })
    } catch (e) {
      if (run !== runId.current) return
      patchSection(id, { status: 'error', error: ctl.signal.aborted ? STOPPED_MESSAGE : errorMessage(e), finishedAt: Date.now() })
    } finally {
      if (controllers.current.get(id) === ctl) controllers.current.delete(id)
      if (run === runId.current) pump()
    }
  }

  function abortAll() {
    queue.current = []
    for (const ctl of controllers.current.values()) ctl.abort()
    controllers.current.clear()
    insightCtl.current?.abort()
    insightCtl.current = null
  }

  const start = useCallback((input: AnalysisInput) => {
    abortAll()
    runId.current += 1
    inputRef.current = input
    queue.current = [...input.sections]
    setAnalysis({
      input,
      sections: Object.fromEntries(input.sections.map((id) => [id, { status: 'queued' }])),
      insights: { status: 'idle' },
      createdAt: new Date().toISOString(),
      stopped: false,
    })
    pump()
  }, [])

  const retry = useCallback((id: SectionId) => {
    if (controllers.current.has(id) || queue.current.includes(id)) return
    insightCtl.current?.abort()
    insightCtl.current = null
    setAnalysis((a) => a && {
      ...a,
      insights: { status: 'idle' },
      sections: { ...a.sections, [id]: { status: 'queued' } },
    })
    queue.current.push(id)
    pump()
  }, [])

  const stop = useCallback(() => {
    abortAll()
    setAnalysis((a) => {
      if (!a) return a
      const sections = { ...a.sections }
      for (const [id, s] of Object.entries(sections) as [SectionId, SectionState][]) {
        if (s.status === 'queued' || s.status === 'running') sections[id] = { ...s, status: 'error', error: STOPPED_MESSAGE, finishedAt: Date.now() }
      }
      return { ...a, sections, stopped: true, insights: a.insights.status === 'running' ? { status: 'idle' } : a.insights }
    })
  }, [])

  const clear = useCallback(() => {
    abortAll()
    runId.current += 1
    inputRef.current = null
    setAnalysis(null)
  }, [])

  const generateInsights = useCallback(async (a: Analysis) => {
    if (insightCtl.current) return
    const done = a.input.sections.filter((id) => a.sections[id]?.status === 'done')
    if (done.length === 0) return
    const failed = a.input.sections.filter((id) => a.sections[id]?.status !== 'done')
    const ctl = new AbortController()
    insightCtl.current = ctl
    const run = runId.current
    setInsights({ status: 'running' })
    try {
      const result = await requestInsights({
        input: a.input,
        sections: done.map((id) => ({ id, data: a.sections[id]!.result!.data })),
        failed,
      }, ctl.signal)
      if (run !== runId.current || ctl.signal.aborted) return
      setInsights({ status: 'done', result })
    } catch (e) {
      if (run !== runId.current || ctl.signal.aborted) return
      setInsights({ status: 'error', error: errorMessage(e) })
    } finally {
      if (insightCtl.current === ctl) insightCtl.current = null
    }
  }, [])

  useEffect(() => {
    if (!analysis || analysis.insights.status !== 'idle') return
    const states = analysis.input.sections.map((id) => analysis.sections[id])
    if (states.some((s) => !s || s.status === 'queued' || s.status === 'running')) return
    if (!states.some((s) => s?.status === 'done')) return
    if (analysis.stopped && !states.every((s) => s?.status === 'done')) return
    void generateInsights(analysis)
  }, [analysis, generateInsights])

  useEffect(() => () => abortAll(), [])

  return { analysis, start, retry, stop, clear, generateInsights }
}
