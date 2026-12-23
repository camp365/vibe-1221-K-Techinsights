import { LOCALE } from '../../shared/language.ts'
import type { Analysis } from '../hooks/useAnalysis.ts'
import { useLanguage } from '../lib/language.ts'
import { HISTORY_LIMIT } from '../lib/persist.ts'

type Props = {
  history: Analysis[]
  currentId: string | null
  onOpen: (id: string) => void
  onRemove: (id: string) => void
  onClear: () => void
}

export function HistoryList({ history, currentId, onOpen, onRemove, onClear }: Props) {
  const { language, t } = useLanguage()
  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(LOCALE[language], {
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(new Date(iso))

  const statusText = (a: Analysis) => {
    const states = a.input.sections.map((id) => a.sections[id]?.status)
    const done = states.filter((s) => s === 'done').length
    const pending = states.some((s) => s === 'queued' || s === 'running')
    if (pending) return t.history.running(done, states.length)
    return t.history.done(done, states.length, states.length - done)
  }

  return (
    <section className="card" aria-labelledby="history-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="history-title" className="text-lg font-bold">
          {t.history.title} <span className="text-sm font-normal text-muted tabular-nums">{t.history.count(history.length)}</span>
        </h2>
        {history.length > 0 && (
          <button
            type="button" className="btn-warn min-h-9 px-3"
            onClick={() => { if (window.confirm(t.history.clearConfirm)) onClear() }}
          >
            {t.history.clearAll}
          </button>
        )}
      </div>
      {history.length === 0 ? (
        <p className="text-sm text-muted">{t.history.empty}</p>
      ) : (
        <ul className="divide-y divide-line">
          {history.map((a) => {
            const current = a.id === currentId
            const done = a.input.sections.filter((id) => a.sections[id]?.status === 'done')
            return (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {a.input.topic}
                    {current && <span className="ml-2 rounded border border-accent/60 px-1.5 py-0.5 text-xs font-medium text-accent">{t.history.current}</span>}
                    {Object.values(a.sections).some((s) => s?.result?.isMock) && (
                      <span className="ml-2 rounded border border-warn/60 px-1.5 py-0.5 text-xs font-medium text-warn">{t.history.sample}</span>
                    )}
                  </p>
                  <p className="text-sm text-muted tabular-nums">
                    {fmtDate(a.createdAt)} · {t.regions[a.input.region]} · {statusText(a)} · {t.history.insightLabel(a.insights.status === 'done' ? t.history.insightDone : t.history.insightNone)}
                  </p>
                  {done.length > 0 && (
                    <p className="text-xs text-muted">{t.history.completedSections} {done.map((id) => t.sections[id]).join(', ')}</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button" className="btn-secondary min-h-9 px-3" disabled={current}
                    onClick={() => onOpen(a.id)} aria-label={t.history.openLabel(a.input.topic)}
                  >
                    {t.history.open}
                  </button>
                  <button
                    type="button" className="btn-warn min-h-9 px-3"
                    onClick={() => { if (window.confirm(t.history.removeConfirm(a.input.topic))) onRemove(a.id) }}
                    aria-label={t.history.removeLabel(a.input.topic)}
                  >
                    {t.history.remove}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">
        {t.history.storage(HISTORY_LIMIT)}
      </p>
    </section>
  )
}
