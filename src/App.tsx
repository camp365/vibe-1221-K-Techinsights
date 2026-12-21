import { useEffect, useMemo, useState } from 'react'
import { MOCK_NOTICE } from '../shared/format.ts'
import { buildReport, reportFileName } from '../shared/report.ts'
import type { HealthResponse, SectionId, SectionResult } from '../shared/schema.ts'
import { Stepper, type Screen } from './components/Stepper.tsx'
import { useAnalysis } from './hooks/useAnalysis.ts'
import { fetchHealth } from './lib/api.ts'
import { downloadText } from './lib/download.ts'
import { InputScreen } from './screens/InputScreen.tsx'
import { InsightScreen } from './screens/InsightScreen.tsx'
import { ReportScreen } from './screens/ReportScreen.tsx'
import { ResultScreen } from './screens/ResultScreen.tsx'

export default function App() {
  const { analysis, start, retry, stop, clear, generateInsights } = useAnalysis()
  const [screen, setScreen] = useState<Screen>(() => (analysis ? 'result' : 'input'))
  const [activeSection, setActiveSection] = useState<SectionId | null>(null)
  const [health, setHealth] = useState<HealthResponse | null>(null)

  useEffect(() => {
    void fetchHealth().then(setHealth)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [screen])

  const results = useMemo(() => {
    const out: Partial<Record<SectionId, SectionResult>> = {}
    if (!analysis) return out
    for (const id of analysis.input.sections) {
      const r = analysis.sections[id]?.result
      if (analysis.sections[id]?.status === 'done' && r) out[id] = r
    }
    return out
  }, [analysis])

  const report = useMemo(() => {
    if (!analysis) return null
    const insights = analysis.insights.status === 'done' ? analysis.insights.result ?? null : null
    return {
      markdown: buildReport({ input: analysis.input, results, insights, createdAt: analysis.createdAt }),
      fileName: reportFileName(analysis.input.topic, new Date(analysis.createdAt)),
    }
  }, [analysis, results])

  const isMock = Boolean(health?.mock) || Object.values(results).some((r) => r?.isMock) || Boolean(analysis?.insights.result?.isMock)

  const reachable: Record<Screen, boolean> = {
    input: true,
    result: Boolean(analysis),
    insight: Boolean(analysis) && (analysis!.insights.status !== 'idle' || Object.keys(results).length > 0),
    report: Object.keys(results).length > 0,
  }

  const active = analysis
    ? (activeSection && analysis.input.sections.includes(activeSection) ? activeSection : analysis.input.sections[0])
    : null

  const download = () => report && downloadText(report.fileName, report.markdown)

  return (
    <div className="min-h-screen">
      {isMock && (
        <div role="status" className="bg-warn px-4 py-2 text-center text-sm font-semibold text-white">
          {MOCK_NOTICE}
        </div>
      )}
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="font-bold text-ink">
            K-R&D <span className="text-accent">TechInsight</span>
          </div>
          <Stepper current={screen} reachable={reachable} onChange={setScreen} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
        {screen === 'input' && (
          <InputScreen
            initial={analysis?.input ?? null}
            hasPrevious={Boolean(analysis)}
            health={health}
            onSubmit={(input) => {
              start(input)
              setActiveSection(input.sections[0])
              setScreen('result')
            }}
          />
        )}
        {screen === 'result' && analysis && active && (
          <ResultScreen
            analysis={analysis}
            active={active}
            onSelect={setActiveSection}
            onRetry={retry}
            onStop={stop}
            onClear={() => { clear(); setScreen('input') }}
            onOpenInsights={() => setScreen('insight')}
          />
        )}
        {screen === 'insight' && analysis && (
          <InsightScreen
            analysis={analysis}
            onJump={(id) => { setActiveSection(id); setScreen('result') }}
            onGenerate={() => void generateInsights(analysis)}
            onDownload={download}
            onOpenReport={() => setScreen('report')}
          />
        )}
        {screen === 'report' && report && (
          <ReportScreen markdown={report.markdown} fileName={report.fileName} onDownload={download} />
        )}
      </main>
    </div>
  )
}
