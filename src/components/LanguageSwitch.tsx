import { useId, useLayoutEffect, useState } from 'react'
import { LANGUAGES, isLanguage, type Language } from '../../shared/language.ts'
import { useLanguage } from '../lib/language.ts'
import { LoadingIcon } from './LoadingIcon.tsx'

// The language selector always shows its wording in English.
const ENGLISH_LANGUAGE_NAMES: Record<Language, string> = {
  ko: 'Korean',
  en: 'English',
  ja: 'Japanese',
}

function GlobeIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
    </svg>
  )
}

export function LanguageSwitch({ loading = false }: { loading?: boolean }) {
  const { language, setLanguage, t } = useLanguage()
  const id = useId()
  // Language chosen by the user, kept until the screen has been updated to that language.
  const [pending, setPending] = useState<Language | null>(null)
  const showLoading = loading || pending !== null

  // Clear the pending selection before the new language is painted, so the icon leaves with that paint.
  useLayoutEffect(() => {
    if (pending !== null && language === pending) setPending(null)
  }, [language, pending])

  const choose = (next: Language) => {
    if (next === language && pending === null) return
    setPending(next)
    // Let the loading icon paint before cached translations are applied and the screen is rendered.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setLanguage(next))
    })
  }

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <span className="flex size-8 shrink-0 items-center justify-center text-accent">
        <GlobeIcon className="size-5" />
      </span>
      <label htmlFor={id} className="sr-only" lang="en">Language</label>
      <select
        id={id}
        value={pending ?? language}
        aria-busy={showLoading}
        lang="en"
        onChange={(e) => {
          if (isLanguage(e.target.value)) choose(e.target.value)
        }}
        className="h-8 cursor-pointer rounded-md border border-line bg-surface px-2 pr-1 text-sm text-ink shadow-sm"
      >
        {LANGUAGES.map((lang) => (
          <option key={lang} value={lang} lang="en">{ENGLISH_LANGUAGE_NAMES[lang]}</option>
        ))}
      </select>
      <span className="flex size-5 shrink-0 items-center justify-center" role="status" aria-live="polite">
        {showLoading && (
          <>
            <LoadingIcon />
            <span className="sr-only">{t.translation.running}</span>
          </>
        )}
      </span>
    </div>
  )
}
