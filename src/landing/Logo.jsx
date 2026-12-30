import LogoMark from './LogoMark'

export default function Logo({ compact = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="size-9" />
      <span className={`text-base font-semibold tracking-tight whitespace-nowrap ${compact ? 'max-sm:sr-only' : ''}`}>Learnivora LMS</span>
    </span>
  )
}
