import { useCallback, useEffect, useRef, useState } from 'react'
import type { AnalysisInput, InsightsResult, SectionId, SectionResult } from '../../shared/schema.ts'
import { analyzeSection, errorMessage, requestInsights } from '../lib/api.ts'
import {
  loadAnalysis, loadHistory, newAnalysisId, saveAnalysis, saveHistory, settleInterrupted, upsertHistory,
} from '../lib/persist.ts'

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
  id: string
  input: AnalysisInput
  sections: Partial<Record<SectionId, SectionState>>
  insights: InsightState
  createdAt: string
  stopped: boolean
}

const MAX_CONCURRENCY = 3
const STOPPED_MESSAGE = '분석을 중지했습니다.'

function initialState() {
  const current = loadAnalysis()
  const stored = loadHistory()
  return { current, history: current ? upsertHistory(stored, current) : stored }
}

export function useAnalysis() {
  const [initial] = useState(initialState)
  const [analysis, setAnalysis] = useState<Analysis | null>(initial.current)
  const [history, setHistory] = useState<Analysis[]>(initial.history)

  const analysisRef = useRef(analysis)
  analysisRef.current = analysis
  const runId = useRef(0)
  const inputRef = useRef<AnalysisInput | null>(analysis?.input ?? null)
  const queue = useRef<SectionId[]>([])
  const controllers = useRef(new Map<SectionId, AbortController>())
  const insightCtl = useRef<AbortController | null>(null)

  useEffect(() => saveAnalysis(analysis), [analysis])

  const historyRef = useRef(history)
  historyRef.current = history

  useEffect(() => {
    if (analysis) setHistory((h) => upsertHistory(h, analysis))
  }, [analysis])

  useEffect(() => {
    const saved = saveHistory(history)
    if (saved.length !== history.length) setHistory(saved)
  }, [history])

  // Leaving or reloading the page stops running requests; store them as retryable failures.
  useEffect(() => {
    const persist = () => {
      const list = analysisRef.current ? upsertHistory(historyRef.current, settleInterrupted(analysisRef.current)) : historyRef.current
      saveHistory(list)
      saveAnalysis(analysisRef.current ? settleInterrupted(analysisRef.current) : null)
    }
    window.addEventListener('pagehide', persist)
    return () => window.removeEventListener('pagehide', persist)
  }, [])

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
    const previous = analysisRef.current
    if (previous) setHistory((h) => upsertHistory(h, settleInterrupted(previous)))
    inputRef.current = input
    queue.current = [...input.sections]
    setAnalysis({
      id: newAnalysisId(),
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

  // Closes the current result. The analysis stays in the history.
  const clear = useCallback(() => {
    abortAll()
    runId.current += 1
    const previous = analysisRef.current
    if (previous) setHistory((h) => upsertHistory(h, settleInterrupted(previous)))
    inputRef.current = null
    setAnalysis(null)
  }, [])

  // Switches to a saved analysis. Running work of the current one is stopped and kept in the history as retryable.
  const openHistory = useCallback((id: string) => {
    const target = history.find((h) => h.id === id)
    if (!target || target.id === analysis?.id) return Boolean(target)
    abortAll()
    runId.current += 1
    inputRef.current = target.input
    if (analysis) setHistory((h) => upsertHistory(h, settleInterrupted(analysis)))
    setAnalysis(settleInterrupted(target))
    return true
  }, [history, analysis?.id])

  const removeHistory = useCallback((id: string) => {
    setHistory((h) => h.filter((x) => x.id !== id))
    if (analysis?.id === id) {
      abortAll()
      runId.current += 1
      inputRef.current = null
      setAnalysis(null)
    }
  }, [analysis?.id])

  const clearHistory = useCallback(() => {
    setHistory([])
    abortAll()
    runId.current += 1
    inputRef.current = null
    setAnalysis(null)
  }, [])

  const generateInsights = useCallback(async (a: Analysis, language?: AnalysisInput['language']) => {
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
        language: language ?? a.input.language,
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

  return { analysis, history, start, retry, stop, clear, generateInsights, openHistory, removeHistory, clearHistory }
}
