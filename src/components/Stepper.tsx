export type Screen = 'input' | 'result' | 'insight' | 'report'

const STEPS: { id: Screen; label: string }[] = [
  { id: 'input', label: '입력' },
  { id: 'result', label: '분석 결과' },
  { id: 'insight', label: '인사이트' },
  { id: 'report', label: '리포트' },
]

type Props = {
  current: Screen
  reachable: Record<Screen, boolean>
  onChange: (s: Screen) => void
}

export function Stepper({ current, reachable, onChange }: Props) {
  return (
    <nav aria-label="진행 단계" className="overflow-x-auto">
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
                  isCurrent ? 'bg-accent font-semibold text-white' : '',
                  !isCurrent && reachable[step.id] ? 'text-accent underline-offset-4 hover:underline' : '',
                  !reachable[step.id] ? 'cursor-not-allowed text-[#8a959c]' : '',
                ].join(' ')}
              >
                <span className="tabular-nums">{'①②③④'[i]}</span>
                <span>{step.label}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
