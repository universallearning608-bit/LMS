/** Light tab that joins the frame's surround, with sloped sides and rounded shoulders.
    edge="top" hangs from the top of the frame, edge="bottom" rises from the bottom.
    On phones the tab shape and glow are dropped, leaving only the content. */
const EDGE = 'M0 0C11 0 16 3 21 11L38 40C43 48 49 52 60 52'
const halo = '[filter:drop-shadow(0_0_4px_var(--color-mint))_drop-shadow(0_0_12px_color-mix(in_srgb,var(--color-mint)_70%,transparent))]'

function Side({ className = '', glow }) {
  return (
    <svg viewBox="0 0 60 52" preserveAspectRatio="none" className={`h-full w-[60px] shrink-0 fill-ink max-sm:hidden ${glow ? 'overflow-visible' : ''} ${className}`} aria-hidden>
      <path d={`${EDGE}V0Z`} />
      {glow && <path d={EDGE} fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke" className="stroke-mint" />}
    </svg>
  )
}

/** glow draws a lit mint line along the tab's outline. */
export default function Notch({ edge = 'top', className = 'h-12 sm:h-[52px]', glow = false, children }) {
  const top = edge === 'top'
  return (
    // the halo sits on the whole tab, so it glows around the outline and leaves no seams inside
    <div className={`flex ${top ? '-mt-px' : '-mb-px'} ${glow ? `${halo} max-sm:![filter:none]` : ''} ${className}`}>
      <Side glow={glow} className={`-mr-px ${top ? '' : '-scale-y-100'}`} />
      <div className="relative min-w-0 flex-1 bg-ink px-1 sm:px-3 max-sm:bg-transparent">
        {children}
        {glow && <span aria-hidden className={`absolute -inset-x-px h-0.5 bg-mint max-sm:hidden ${top ? '-bottom-px' : '-top-px'}`} />}
      </div>
      <Side glow={glow} className={`-ml-px ${top ? '-scale-x-100' : '-scale-100'}`} />
    </div>
  )
}
