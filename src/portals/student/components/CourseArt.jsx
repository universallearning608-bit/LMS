import { useId } from 'react'

/* Original subject objects, lit from the top left so they sit like small physical things on the card. */
export default function CourseArt({ name, className = '' }) {
  const id = useId()
  const fill = (tone) => `url(#${id}${tone})`
  const grad = (tone, from, to) => (
    <linearGradient id={id + tone} x1="0" y1="0" x2="0.9" y2="1">
      <stop offset="0" style={{ stopColor: from }} />
      <stop offset="1" style={{ stopColor: to }} />
    </linearGradient>
  )
  const art = {
    tree: (
      <>
        <path d="M60 28 34 62M60 28 86 62M34 62 20 94M34 62 50 94" className="stroke-night" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="60" cy="28" r="17" fill={fill('dark')} />
        <circle cx="34" cy="62" r="14" fill={fill('mint')} />
        <circle cx="86" cy="62" r="14" fill={fill('mint')} />
        <circle cx="20" cy="94" r="11" fill={fill('white')} />
        <circle cx="50" cy="94" r="11" fill={fill('white')} />
      </>
    ),
    database: [70, 47, 24].map((y, i) => (
      <g key={y}>
        <path d={`M24 ${y}v16c0 7 16 12 36 12s36-5 36-12V${y}z`} fill={fill(i === 1 ? 'mint' : 'dark')} />
        <ellipse cx="60" cy={y} rx="36" ry="12" fill={fill('white')} />
        <circle cx="38" cy={y + 17} r="3" className="fill-mint" />
      </g>
    )),
    chip: (
      <>
        {[42, 60, 78].map((n) => <path key={n} d={`M${n} 14v92M14 ${n}h92`} className="stroke-night" strokeWidth="5" strokeLinecap="round" />)}
        <rect x="26" y="26" width="68" height="68" rx="16" fill={fill('dark')} />
        <rect x="42" y="42" width="36" height="36" rx="9" fill={fill('mint')} />
      </>
    ),
    globe: (
      <>
        <circle cx="60" cy="60" r="36" fill={fill('mint')} />
        <g fill="none" className="stroke-night/45" strokeWidth="2">
          <ellipse cx="60" cy="60" rx="16" ry="36" />
          <path d="M24 60h72M30 40h60M30 80h60" />
        </g>
        <ellipse cx="60" cy="60" rx="54" ry="19" transform="rotate(-24 60 60)" fill="none" className="stroke-night" strokeWidth="3" />
        <circle cx="105" cy="39" r="9" fill={fill('dark')} />
        <circle cx="17" cy="82" r="7" fill={fill('white')} />
      </>
    ),
    solids: (
      <>
        <path d="M22 44 50 30l28 14-28 14z" fill={fill('white')} />
        <path d="M22 44 50 58v34L22 78z" fill={fill('mint')} />
        <path d="M78 44 50 58v34l28-14z" fill={fill('dark')} />
        <circle cx="90" cy="82" r="20" fill={fill('dark')} />
        <path d="M88 14l20 36c-6 7-34 7-40 0z" fill={fill('mint')} />
      </>
    ),
    browser: (
      <>
        <rect x="14" y="22" width="92" height="76" rx="12" fill={fill('white')} />
        <path d="M14 34a12 12 0 0 1 12-12h68a12 12 0 0 1 12 12v8H14z" fill={fill('dark')} />
        {[26, 36, 46].map((x) => <circle key={x} cx={x} cy="32" r="3" className="fill-mint" />)}
        <path d="m45 58-13 12 13 12M75 58l13 12-13 12M66 54 54 86" fill="none" className="stroke-night" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    speech: (
      <>
        <path d="M14 30a14 14 0 0 1 14-14h44a14 14 0 0 1 14 14v22a14 14 0 0 1-14 14H44L24 82V66a14 14 0 0 1-10-14z" fill={fill('dark')} />
        <path d="M44 58a12 12 0 0 1 12-12h38a12 12 0 0 1 12 12v22a12 12 0 0 1-9 12v14L80 92H56a12 12 0 0 1-12-12z" fill={fill('mint')} />
        {[62, 75, 88].map((x) => <circle key={x} cx={x} cy="69" r="4" className="fill-night" />)}
      </>
    ),
  }[name]
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={`drop-shadow-[0_12px_10px_rgb(21_22_26/0.2)] ${className}`}>
      <defs>
        {grad('dark', '#4a4d57', 'var(--color-night)')}
        {grad('mint', 'var(--color-aqua)', 'var(--color-mint-deep)')}
        {grad('white', '#ffffff', '#cfd4da')}
      </defs>
      {art}
    </svg>
  )
}
