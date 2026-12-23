import { IPC_LOOKUP_URL, KSIC_LOOKUP_URL, codeStatus } from '../../../shared/format.ts'
import type { CodeCheckStatus, SectionResult } from '../../../shared/schema.ts'
import { useMessages } from '../../lib/language.ts'
import { SourceRefs } from '../Sources.tsx'
import { TableWrap } from '../TableWrap.tsx'

function StatusTag({ status }: { status: CodeCheckStatus }) {
  const t = useMessages()
  const ok = status === 'verified'
  const bad = status === 'notFound' || status === 'formatError'
  return (
    <span
      className={[
        'inline-block rounded border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap',
        ok ? 'border-accent text-accent' : bad ? 'border-warn text-warn' : 'border-line text-muted',
      ].join(' ')}
    >
      {t.format.codeStatus[status]}
    </span>
  )
}

export function CodesView({ result }: { result: SectionResult<'ksic' | 'ipc'> }) {
  const t = useMessages()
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
      <TableWrap caption={isKsic ? t.views.ksicTable : t.views.ipcTable}>
        <thead>
          <tr>
            <th>{t.report.code}</th><th>{isKsic ? t.report.codeName : t.report.codeContent}</th>
            <th>{t.report.reason}</th><th>{t.report.verification}</th><th>{t.report.sources}</th>
          </tr>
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
        {t.views.checkCodes}{' '}
        <a href={isKsic ? KSIC_LOOKUP_URL : IPC_LOOKUP_URL} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
          {isKsic ? t.views.portalLink : t.views.ipcLink}
        </a>
      </p>
    </div>
  )
}
