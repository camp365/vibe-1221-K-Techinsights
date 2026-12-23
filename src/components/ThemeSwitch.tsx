import { useId, useState } from 'react'
import { applyTheme, readTheme, type Theme } from '../lib/theme.ts'

function SunIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  )
}

function MoonIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  )
}

export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(readTheme)
  const selectId = useId()

  const choose = (next: Theme) => {
    setTheme(next)
    applyTheme(next)
  }

  const iconButton = 'flex size-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-accent-soft'

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        className={`${iconButton} ${theme === 'light' ? 'text-[#f5a623]' : 'text-faint'}`}
        aria-label="Light theme"
        lang="en"
        aria-pressed={theme === 'light'}
        onClick={() => choose('light')}
      >
        <SunIcon className="size-5" />
      </button>

      <label htmlFor={selectId} className="sr-only" lang="en">Theme</label>
      <select
        id={selectId}
        value={theme}
        lang="en"
        onChange={(e) => choose(e.target.value === 'dark' ? 'dark' : 'light')}
        className="h-8 cursor-pointer rounded-md border border-line bg-surface px-2 pr-1 text-sm text-ink shadow-sm"
      >
        <option value="light" lang="en">Light</option>
        <option value="dark" lang="en">Dark</option>
      </select>

      <button
        type="button"
        className={`${iconButton} ${theme === 'dark' ? 'text-[#8aa0c8]' : 'text-faint'}`}
        aria-label="Dark theme"
        lang="en"
        aria-pressed={theme === 'dark'}
        onClick={() => choose('dark')}
      >
        <MoonIcon className="size-5" />
      </button>
    </div>
  )
}
