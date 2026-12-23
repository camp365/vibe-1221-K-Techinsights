export function LoadingIcon({ className = 'size-5' }: { className?: string }) {
  return (
    // Animate an HTML wrapper so the browser can rotate the icon on the compositor while the main thread is busy.
    <span className={`language-loading-icon inline-flex shrink-0 text-accent ${className}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="size-full" fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </span>
  )
}
