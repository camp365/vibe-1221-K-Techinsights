import { useEffect, useState } from 'react'
import type { Messages } from '../../shared/messages.ts'

export function useNow(active: boolean, intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [active, intervalMs])
  return now
}

export function fmtElapsed(ms: number, t?: Messages) {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (!t) return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`
  return s < 60 ? t.result.seconds(s) : t.result.minutes(Math.floor(s / 60), String(s % 60).padStart(2, '0'))
}
