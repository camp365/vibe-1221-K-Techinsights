import { useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { copyText } from '../lib/download.ts'

type Props = {
  markdown: string
  fileName: string
  onDownload: () => void
}

export function ReportScreen({ markdown, fileName, onDownload }: Props) {
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'fail'>('idle')

  const copy = async () => {
    setCopyState((await copyText(markdown)) ? 'ok' : 'fail')
    setTimeout(() => setCopyState('idle'), 2500)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">리서치 보고서</h1>
          <p className="text-sm break-all text-muted">{fileName}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm" aria-live="polite">
            {copyState === 'ok' && '복사했습니다.'}
            {copyState === 'fail' && <span className="text-warn">복사하지 못했습니다.</span>}
          </span>
          <button type="button" className="btn-secondary" onClick={copy}>전체 복사</button>
          <button type="button" className="btn-primary" onClick={onDownload}>다운로드</button>
        </div>
      </div>
      <article className="card report-md min-w-0" aria-label="보고서 미리보기">
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
            table: ({ node: _node, ...props }) => (
              <div className="max-w-full overflow-x-auto" role="region" aria-label="표" tabIndex={0}><table {...props} /></div>
            ),
          }}
        >
          {markdown}
        </Markdown>
      </article>
    </div>
  )
}
