import { useEffect, useState } from 'react'
import { copyText } from '../lib/download.ts'
import { useMessages } from '../lib/language.ts'

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const t = useMessages()
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'fail'>('idle')

  useEffect(() => {
    if (copyState === 'idle') return
    const timer = setTimeout(() => setCopyState('idle'), 2500)
    return () => clearTimeout(timer)
  }, [copyState])

  const copy = async () => {
    setCopyState((await copyText(text)) ? 'ok' : 'fail')
  }

  return (
    <>
      <span className="text-sm" aria-live="polite">
        {copyState === 'ok' && t.copy.ok}
        {copyState === 'fail' && <span className="text-warn">{t.copy.fail}</span>}
      </span>
      <button type="button" className="btn-secondary" onClick={copy}>{label ?? t.copy.all}</button>
    </>
  )
}
