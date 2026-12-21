import { CODE_STATUS_LABELS, IPC_LOOKUP_URL, KSIC_LOOKUP_URL, codeStatus } from '../../../shared/format.ts'
import type { CodeCheckStatus, SectionResult } from '../../../shared/schema.ts'
import { SourceRefs } from '../Sources.tsx'
import { TableWrap } from '../TableWrap.tsx'

function StatusTag({ status }: { status: CodeCheckStatus }) {
  const ok = status === 'verified'
  const bad = status === 'notFound' || status === 'formatError'
  return (
    <span
      className={[
        'inline-block rounded border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap',
        ok ? 'border-accent text-accent' : bad ? 'border-warn text-warn' : 'border-line text-muted',
      ].join(' ')}
    >
      {CODE_STATUS_LABELS[status]}
    </span>
  )
}

export function CodesView({ result }: { result: SectionResult<'ksic' | 'ipc'> }) {
  const isKsic = result.id === 'ksic'
  const rows = result.id === 'ksic'
    ? result.data.codes.map((c) => {
        const chk = codeStatus(result, c.code)
        return { code: c.code, name: chk.officialName ?? c.name, reason: c.reason, status: chk.status, sourceIds: c.sourceIds }
      })
    : result.data.codes.map((c) => ({
        code: c.code, name: c.title, reason: c.reason, status: codeStatus(result, c.code).status, sourceIds: c.sourceIds,
      }))

  return (
    <div className="space-y-3">
      <TableWrap caption={isKsic ? '한국표준산업분류 코드 후보' : 'IPC 코드 후보'}>
        <thead>
          <tr><th>코드</th><th>{isKsic ? '항목명' : '내용'}</th><th>선정 이유</th><th>검증 상태</th><th>출처</th></tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="font-medium whitespace-nowrap tabular-nums">{r.code}</td>
              <td className="min-w-40">{r.name}</td>
              <td className="min-w-48">{r.reason}</td>
              <td><StatusTag status={r.status} /></td>
              <td><SourceRefs ids={r.sourceIds} sources={result.sources} /></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      <p className="text-sm text-muted">
        코드는 공식 자료에서 직접 확인해 주세요:{' '}
        <a href={isKsic ? KSIC_LOOKUP_URL : IPC_LOOKUP_URL} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
          {isKsic ? '통계분류포털 (새 창)' : 'WIPO IPC Publication (새 창)'}
        </a>
      </p>
    </div>
  )
}
