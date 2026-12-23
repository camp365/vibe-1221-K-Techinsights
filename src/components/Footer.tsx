import { useMessages } from '../lib/language.ts'

const TECH_STACK = [
  'React',
  'TypeScript',
  'Vite',
  'Tailwind CSS',
  'Nitro',
  'OpenAI',
  'Zod',
  'Recharts',
  'react-markdown',
] as const

export function Footer() {
  const t = useMessages()

  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-4 px-4 py-4 text-center text-sm text-muted">
        <div className="w-full">
          <p className="font-semibold text-ink">{t.footer.techStack}</p>
          <p className="mt-1">{TECH_STACK.join(' · ')}</p>
        </div>
        <div className="w-full">
          <p className="font-semibold text-ink">{t.footer.developer}</p>
          <p className="mt-1 text-ink">
            {t.footer.developerName}{' '}
            <a className="text-accent underline underline-offset-2" href={`mailto:${t.footer.developerEmail}`}>
              {t.footer.developerEmail}
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
