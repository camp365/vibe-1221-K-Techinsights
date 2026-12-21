import type { ReactNode } from 'react'
import { NA } from '../../shared/format.ts'

export function TableWrap({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="max-w-full overflow-x-auto rounded-md border border-line bg-white" role="region" aria-label={caption} tabIndex={0}>
      <table className="data-table">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  )
}

export function Na({ value }: { value: string }) {
  return value === NA ? <span className="text-muted italic">{value}</span> : <>{value}</>
}
