import { useMessages } from '../lib/language.ts'

export type Screen = 'input' | 'result' | 'insight' | 'report'

const STEPS: { id: Screen; label: 'input' | 'result' | 'insight' | 'report' }[] = [
  { id: 'input', label: 'input' },
  { id: 'result', label: 'result' },
  { id: 'insight', label: 'insight' },
  { id: 'report', label: 'report' },
]

type Props = {
  current: Screen
  reachable: Record<Screen, boolean>
  onChange: (s: Screen) => void
}

export function Stepper({ current, reachable, onChange }: Props) {
  const t = useMessages()
  return (
    <nav aria-label={t.steps.nav} className="overflow-x-auto">
      <ol className="flex min-w-max items-center gap-1 text-sm sm:gap-2">
        {STEPS.map((step, i) => {
          const isCurrent = step.id === current
          const enabled = reachable[step.id] && !isCurrent
          return (
            <li key={step.id} className="flex items-center gap-1 sm:gap-2">
              {i > 0 && <span aria-hidden="true" className="text-muted">→</span>}
              <button
                type="button"
                onClick={() => onChange(step.id)}
                disabled={!enabled}
                aria-current={isCurrent ? 'step' : undefined}
                className={[
                  'flex min-h-9 items-center gap-1.5 rounded-md px-2 py-1 sm:px-3',
                  isCurrent ? 'bg-accent font-semibold text-on-accent' : '',
                  !isCurrent && reachable[step.id] ? 'text-accent underline-offset-4 hover:underline' : '',
                  !reachable[step.id] ? 'cursor-not-allowed text-faint' : '',
                ].join(' ')}
              >
                <span className="tabular-nums">{'①②③④'[i]}</span>
                <span>{t.steps[step.label]}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
