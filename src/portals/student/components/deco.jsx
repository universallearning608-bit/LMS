/* Small visual pieces the Classes and Assignments pages share. */

/* quiet line work behind a heading; decoration only */
export const Rings = ({ className }) => (
  <svg aria-hidden viewBox="0 0 200 200" fill="none" stroke="currentColor" className={`pointer-events-none absolute ${className}`}>
    {[34, 58, 82, 98].map((r) => <circle key={r} cx="100" cy="100" r={r} />)}
  </svg>
)

export const Initials = ({ name, className = 'size-10 text-sm' }) => (
  <span aria-hidden className={`grid shrink-0 place-items-center rounded-full bg-night font-display font-bold text-ink ${className}`}>
    {name.replace(/^(Dr|Prof|Mr|Mrs|Ms)\.?\s+/i, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('')}
  </span>
)
