import { useId } from 'react'

export default function Logo({ compact = false, className = '' }) {
  const bite = useId()
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
        <mask id={bite}>
          <rect width="32" height="32" fill="white" />
          <circle cx="26" cy="6" r="6.5" fill="black" />
        </mask>
        <circle cx="16" cy="16" r="14" className="fill-current" mask={`url(#${bite})`} />
      </svg>
      <span className={`text-base font-semibold tracking-tight whitespace-nowrap ${compact ? 'max-sm:sr-only' : ''}`}>Learnivora LMS</span>
    </span>
  )
}
