import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LANGUAGES, type Language } from '../shared/language.ts'
import { MESSAGES } from '../shared/messages.ts'
import type { HealthResponse, SectionId, SectionResult } from '../shared/schema.ts'
import { Footer } from './components/Footer.tsx'
import { LanguagePane } from './components/LanguagePane.tsx'
import { LanguageSwitch } from './components/LanguageSwitch.tsx'
import { Stepper, type Screen } from './components/Stepper.tsx'
import { ThemeSwitch } from './components/ThemeSwitch.tsx'
import { useAnalysis } from './hooks/useAnalysis.ts'
import { cachedAnalysisFor, useTranslatedAnalysis } from './hooks/useTranslatedAnalysis.ts'
import { fetchHealth } from './lib/api.ts'
import { LanguageContext, readLanguage, saveLanguage } from './lib/language.ts'
import { InputScreen } from './screens/InputScreen.tsx'
import { itemTranslation } from './screens/ResultScreen.tsx'

export default function App() {
  const [language, setLanguageState] = useState<Language>(readLanguage)
  const setLanguage = (next: Language) => {
    setLanguageState(next)
    saveLanguage(next)
  }

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const languageValue = useMemo(
    () => ({ language, setLanguage, t: MESSAGES[language] }),
    [language],
  )

  return (
    <LanguageContext.Provider value={languageValue}>
      <AppContent language={language} />
    </LanguageContext.Provider>
  )
}

function AppContent({ language }: { language: Language }) {
  const t = MESSAGES[language]
  const { analysis: original, history, start, retry, stop, clear, generateInsights, openHistory, removeHistory, clearHistory } = useAnalysis()
  // Always open on the input screen. A saved analysis stays available from history and the stepper.
  const [screen, setScreen] = useState<Screen>('input')
  const [activeSection, setActiveSection] = useState<SectionId | null>(null)
  const priorityActive = original
    ? (activeSection && original.input.sections.includes(activeSection) ? activeSection : original.input.sections[0] ?? null)
    : null
  const priority = useMemo(() => ({ screen, active: priorityActive }), [screen, priorityActive])
  const { analysis, translation } = useTranslatedAnalysis(original, language, priority)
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

  const clearResults = useCallback(() => { clear(); setScreen('input') }, [clear])
  const openInsights = useCallback(() => setScreen('insight'), [])
  const openReport = useCallback(() => setScreen('report'), [])
  const jumpToSection = useCallback((id: SectionId) => { setActiveSection(id); setScreen('result') }, [])
  const originalRef = useRef(original)
  originalRef.current = original
  const languageRef = useRef(language)
  languageRef.current = language
  const generateCurrentInsights = useCallback(() => {
    if (originalRef.current) void generateInsights(originalRef.current, languageRef.current)
  }, [generateInsights])

  // Prepare the other languages after the current screen has been shown, one language at a time.
  const [preparedCount, setPreparedCount] = useState(0)
  const prepared = useMemo(() => {
    void translation
    const out: Partial<Record<Language, NonNullable<ReturnType<typeof cachedAnalysisFor>>>> = {}
    for (const target of LANGUAGES) {
      const value = cachedAnalysisFor(original, target)
      if (value) out[target] = value
    }
    return out
  }, [original, translation])
  const otherLanguages = LANGUAGES.filter((target) => target !== language && prepared[target])

  useEffect(() => {
    if (preparedCount >= LANGUAGES.length) return
    const advance = () => setPreparedCount((count) => count + 1)
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(advance, { timeout: 2000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = window.setTimeout(advance, 300)
    return () => window.clearTimeout(id)
  }, [preparedCount])

  const mountedOthers = otherLanguages.slice(0, preparedCount)
  const paneLanguages = LANGUAGES.filter((target) => target === language || mountedOthers.includes(target))

  // Show the loading icon until the screen currently being viewed is displayed in the selected language.
  const translationLoading =
    screen === 'result' && active
      ? itemTranslation(translation, active)?.status === 'running'
      : screen === 'insight'
        ? analysis?.insights.status === 'done' && itemTranslation(translation, 'insights')?.status === 'running'
        : screen === 'report'
          ? translation.status === 'running'
          : false
  const languageLoading = translationLoading

  return (
    <div className="flex min-h-screen flex-col">
      {isMock && (
        <div role="status" className="bg-warn px-4 py-2 text-center text-sm font-semibold text-on-warn">
          {t.format.mockNotice}
        </div>
      )}
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="font-bold text-ink">
              <span className="text-accent">Techlnsight</span>
            </div>
            <div className="flex items-center gap-2">
              <LanguageSwitch loading={languageLoading} />
              <ThemeSwitch />
            </div>
          </div>
          <Stepper current={screen} reachable={reachable} onChange={setScreen} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        {screen === 'input' && (
          <InputScreen
            initial={original?.input ?? null}
            hasPrevious={Boolean(original)}
            health={health}
            onSubmit={(input) => {
              start({ ...input, language })
              setActiveSection(input.sections[0])
              setScreen('result')
            }}
            history={history}
            currentId={original?.id ?? null}
            onOpenHistory={(id) => {
              if (!openHistory(id)) return
              setActiveSection(null)
              setScreen('result')
            }}
            onRemoveHistory={removeHistory}
            onClearHistory={clearHistory}
          />
        )}
        {screen === 'input' ? null : (
          <div className="relative">
            {paneLanguages.map((paneLanguage) => {
              const pane = paneLanguage === language
                ? (translation.status === 'idle' && prepared[paneLanguage] ? prepared[paneLanguage] : { analysis: analysis!, translation })
                : prepared[paneLanguage]
              if (!pane?.analysis) return null
              return (
                <LanguagePane
                  key={paneLanguage}
                  language={paneLanguage}
                  hidden={paneLanguage !== language}
                  screen={screen}
                  analysis={pane.analysis}
                  translation={pane.translation}
                  active={active}
                  onSelect={setActiveSection}
                  onRetry={retry}
                  onStop={stop}
                  onClear={clearResults}
                  onOpenInsights={openInsights}
                  onJump={jumpToSection}
                  onGenerate={generateCurrentInsights}
                  onOpenReport={openReport}
                />
              )
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
