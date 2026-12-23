import { memo } from 'react'
import type { Language } from '../../shared/language.ts'
import { MESSAGES } from '../../shared/messages.ts'
import { buildReport, reportFileName } from '../../shared/report.ts'
import type { SectionId, SectionResult } from '../../shared/schema.ts'
import type { Analysis } from '../hooks/useAnalysis.ts'
import { downloadText } from '../lib/download.ts'
import { LanguageContext } from '../lib/language.ts'
import { InsightScreen } from '../screens/InsightScreen.tsx'
import { ReportScreen } from '../screens/ReportScreen.tsx'
import { ResultScreen, type TranslationState } from '../screens/ResultScreen.tsx'
import type { Screen } from './Stepper.tsx'

type Props = {
  language: Language
  hidden: boolean
  screen: Screen
  analysis: Analysis
  translation: TranslationState
  active: SectionId | null
  onSelect: (id: SectionId) => void
  onRetry: (id: SectionId) => void
  onStop: () => void
  onClear: () => void
  onOpenInsights: () => void
  onJump: (id: SectionId) => void
  onGenerate: () => void
  onOpenReport: () => void
}

function resultsOf(analysis: Analysis) {
  const out: Partial<Record<SectionId, SectionResult>> = {}
  for (const id of analysis.input.sections) {
    const result = analysis.sections[id]?.result
    if (analysis.sections[id]?.status === 'done' && result) out[id] = result
  }
  return out
}

const LanguagePaneContent = memo(function LanguagePaneContent({
  language, screen, analysis, translation, active,
  onSelect, onRetry, onStop, onClear, onOpenInsights, onJump, onGenerate, onOpenReport,
}: Props) {
  const results = resultsOf(analysis)
  const insights = analysis.insights.status === 'done' ? analysis.insights.result ?? null : null
  const markdown = buildReport({ input: analysis.input, results, insights, createdAt: analysis.createdAt, language })
  const fileName = reportFileName(analysis.input.topic, new Date(analysis.createdAt))

  return (
    <LanguageContext.Provider value={{ language, setLanguage: () => {}, t: MESSAGES[language] }}>
      {screen === 'result' && active && (
        <ResultScreen
          analysis={analysis}
          active={active}
          onSelect={onSelect}
          onRetry={onRetry}
          onStop={onStop}
          onClear={onClear}
          onOpenInsights={onOpenInsights}
          translation={translation}
        />
      )}
      {screen === 'insight' && (
        <InsightScreen
          analysis={analysis}
          onJump={onJump}
          onGenerate={onGenerate}
          onOpenReport={onOpenReport}
          translation={translation}
        />
      )}
      {screen === 'report' && (
        <ReportScreen
          markdown={markdown}
          fileName={fileName}
          onDownload={() => downloadText(fileName, markdown)}
          translation={translation}
        />
      )}
    </LanguageContext.Provider>
  )
}, (previous, next) =>
  previous.language === next.language &&
  previous.screen === next.screen &&
  previous.analysis === next.analysis &&
  previous.translation.status === next.translation.status &&
  previous.translation.byKind === next.translation.byKind &&
  previous.active === next.active &&
  previous.onSelect === next.onSelect &&
  previous.onRetry === next.onRetry &&
  previous.onStop === next.onStop &&
  previous.onClear === next.onClear &&
  previous.onOpenInsights === next.onOpenInsights &&
  previous.onJump === next.onJump &&
  previous.onGenerate === next.onGenerate &&
  previous.onOpenReport === next.onOpenReport,
)

// Keep each prepared language mounted so selecting it can show the already rendered screen.
// The visibility wrapper changes without rendering the prepared content again.
export function LanguagePane(props: Props) {
  const { language, hidden } = props
  return (
    <div
      lang={language}
      data-language-pane={language}
      data-language-pane-hidden={hidden ? '' : undefined}
      className={hidden ? 'language-pane-hidden' : undefined}
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
    >
      <LanguagePaneContent {...props} />
    </div>
  )
}
