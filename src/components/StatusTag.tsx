import type { SectionStatus } from '../hooks/useAnalysis.ts'

export const STATUS_LABELS: Record<SectionStatus, string> = {
  queued: '대기',
  running: '조사 중',
  done: '완료',
  error: '실패',
}

const STATUS_STYLES: Record<SectionStatus, string> = {
  queued: 'border-line text-muted',
  running: 'border-accent/50 text-accent',
  done: 'border-accent bg-accent text-white',
  error: 'border-warn text-warn',
}

const STATUS_MARKS: Record<SectionStatus, string> = {
  queued: '○',
  running: '◐',
  done: '●',
  error: '✕',
}

export function StatusTag({ status }: { status: SectionStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ${STATUS_STYLES[status]}`}>
      <span aria-hidden="true">{STATUS_MARKS[status]}</span>
      {STATUS_LABELS[status]}
    </span>
  )
}
