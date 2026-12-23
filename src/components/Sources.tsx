import { safeUrl } from '../../shared/format.ts'
import type { Source } from '../../shared/schema.ts'
import { evidenceLevel, type EvidenceLevel } from '../../shared/verify.ts'
import { useMessages } from '../lib/language.ts'

const BADGE_TONE: Record<EvidenceLevel, string> = {
  multi: 'border-accent/60 text-accent',
  single: 'border-line text-muted',
  none: 'border-warn/60 text-warn',
}

export function EvidenceBadge({ ids, sources }: { ids: string[]; sources: Source[] }) {
  const t = useMessages()
  const level = evidenceLevel(ids, sources)
  return (
    <span className={`inline-block rounded border px-1.5 py-0.5 text-xs font-medium whitespace-normal ${BADGE_TONE[level]}`}>
      {t.format.evidence[level]}
    </span>
  )
}

export function SourceRefs({ ids, sources }: { ids: string[]; sources: Source[] }) {
  const t = useMessages()
  const linked = [...new Set(ids)]
    .map((id) => sources.find((s) => s.id === id))
    .filter((s): s is Source => Boolean(s && safeUrl(s.url)))

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <EvidenceBadge ids={ids} sources={sources} />
      {linked.map((s) => (
        <a
          key={s.id}
          href={safeUrl(s.url)!}
          target="_blank"
          rel="noopener noreferrer"
          title={s.title}
          aria-label={t.views.sourceLabel(s.id, s.title)}
          className="rounded border border-accent/40 px-1 text-xs font-medium text-accent tabular-nums hover:bg-accent-soft"
        >
          {s.id}
        </a>
      ))}
    </span>
  )
}

export function SourceList({ sources }: { sources: Source[] }) {
  const t = useMessages()
  if (sources.length === 0) return null
  return (
    <section aria-label={t.views.sectionSources} className="mt-6 border-t border-line pt-4">
      <h4 className="mb-2 text-sm font-semibold">{t.report.sources}</h4>
      <ol className="space-y-1 text-sm">
        {sources.map((s) => {
          const url = safeUrl(s.url)
          return (
            <li key={s.id} className="flex gap-2">
              <span className="shrink-0 font-medium text-muted tabular-nums">{s.id}</span>
              {url ? (
                <a href={url} target="_blank" rel="noopener noreferrer" className="min-w-0 break-all text-accent underline underline-offset-2">
                  {s.title || url}
                </a>
              ) : (
                <span className="text-muted">{s.title} {t.views.blockedLink}</span>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
