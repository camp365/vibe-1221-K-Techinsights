import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CopyButton } from '../components/CopyButton.tsx'
import { DataTable } from '../components/TableWrap.tsx'
import { useMessages } from '../lib/language.ts'
import { TranslationNotice, type TranslationState } from './ResultScreen.tsx'

type Props = {
  markdown: string
  fileName: string
  onDownload: () => void
  translation?: TranslationState
}

export function ReportScreen({ markdown, fileName, onDownload, translation }: Props) {
  const t = useMessages()
  const translating = translation?.status === 'running' || translation?.status === 'error'
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{t.report.title}</h1>
          <p className="text-sm break-all text-muted">{fileName}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!translating && <CopyButton text={markdown} label={t.report.copy} />}
          <button type="button" className="btn-primary" onClick={onDownload} disabled={translating}>{t.report.download}</button>
        </div>
      </div>
      <TranslationNotice translation={translation} />
      {!translating && (
        <article className="card report-md min-w-0" aria-label={t.report.preview}>
          <Markdown
            remarkPlugins={[remarkGfm]}
            components={{
              a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
              table: ({ node: _node, ...props }) => (
                <div className="max-w-full overflow-x-auto" role="region" aria-label={t.report.table} tabIndex={0}><DataTable {...props} /></div>
              ),
            }}
          >
            {markdown}
          </Markdown>
        </article>
      )}
    </div>
  )
}
