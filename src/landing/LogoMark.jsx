import { useId } from 'react'

/** The Learnivora mark on its own, without the name. */
export default function LogoMark({ className = '' }) {
  const id = useId()
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <mask id={id}>
        <rect width="32" height="32" fill="white" />
        <circle cx="26" cy="6" r="6.5" fill="black" />
      </mask>
      <circle cx="16" cy="16" r="14" fill="currentColor" mask={`url(#${id})`} />
    </svg>
  )
}
