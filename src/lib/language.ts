import { createContext, useContext } from 'react'
import { isLanguage, type Language } from '../../shared/language.ts'
import { MESSAGES, type Messages } from '../../shared/messages.ts'

export const LANGUAGE_KEY = 'krnd.language'

export function readLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY)
    return isLanguage(saved) ? saved : 'ko'
  } catch {
    return 'ko'
  }
}

export function saveLanguage(language: Language) {
  document.documentElement.lang = language
  try {
    localStorage.setItem(LANGUAGE_KEY, language)
  } catch {
    // localStorage unavailable
  }
}

type LanguageContextValue = {
  language: Language
  setLanguage: (language: Language) => void
  t: Messages
}

export const LanguageContext = createContext<LanguageContextValue>({
  language: 'ko',
  setLanguage: () => {},
  t: MESSAGES.ko,
})

export const useLanguage = () => useContext(LanguageContext)

export const useMessages = () => useContext(LanguageContext).t
