import LogoMark from '../LogoMark'

/* The dark card frame and text helpers shared by the white sections. */
export function Card({ children, className = '' }) {
  return (
    <div className={`w-full text-left [container-type:inline-size] ${className}`}>
      <div className="card-face h-[22.5em] overflow-hidden rounded-[1.6em] border border-ink/15 bg-bg p-[1.3em] text-[calc(100cqw/36)] text-ink shadow-[0_2.5em_4em_-2.5em_rgb(21_22_26/0.55)]">
        {children}
      </div>
    </div>
  )
}

export function Eyebrow({ children }) {
  return (
    <p className="inline-flex items-center gap-2 text-sm font-semibold text-[color-mix(in_srgb,var(--color-mint-deep)_70%,var(--color-night))]">
      <LogoMark className="size-4" />{children}
    </p>
  )
}

export const reveal = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { delay, duration: 0.6 },
})

export const heading = 'bg-linear-to-r from-night/55 via-night to-night bg-clip-text pb-[0.1em] font-display text-[clamp(2.25rem,4.4vw,3.75rem)] leading-[1.08] tracking-[-0.01em] text-balance text-transparent'
