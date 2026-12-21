import { safeUrl } from '../../shared/format.ts'
import type { Source } from '../../shared/schema.ts'

export function SourceRefs({ ids, sources }: { ids: string[]; sources: Source[] }) {
  const linked = [...new Set(ids)]
    .map((id) => sources.find((s) => s.id === id))
    .filter((s): s is Source => Boolean(s && safeUrl(s.url)))

  if (linked.length === 0) {
    return <span className="text-xs font-medium whitespace-nowrap text-warn">근거 없음</span>
  }
  return (
    <span className="inline-flex flex-wrap gap-1">
      {linked.map((s) => (
        <a
          key={s.id}
          href={safeUrl(s.url)!}
          target="_blank"
          rel="noopener noreferrer"
          title={s.title}
          aria-label={`출처 ${s.id}: ${s.title} (새 창)`}
          className="rounded border border-accent/40 px-1 text-xs font-medium text-accent tabular-nums hover:bg-accent-soft"
        >
          {s.id}
        </a>
      ))}
    </span>
  )
}

export function SourceList({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null
  return (
    <section aria-label="이 항목의 출처" className="mt-6 border-t border-line pt-4">
      <h4 className="mb-2 text-sm font-semibold">출처</h4>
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
                <span className="text-muted">{s.title} (허용되지 않는 링크)</span>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
