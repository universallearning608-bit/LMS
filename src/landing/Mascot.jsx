import { useId } from 'react'

/** Pip, the Universal Learning owl. Original artwork, shaded to sit in the sunrise light. */
export default function Mascot({ className = '' }) {
  const id = useId().replace(/:/g, '')
  const fill = (name) => `url(#${id}${name})`
  const radial = (name, cx, cy, r, stops) => (
    <radialGradient id={id + name} cx={cx} cy={cy} r={r}>
      {stops.map(([offset, color, opacity = 1]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
    </radialGradient>
  )
  const linear = (name, stops, x2 = '0', y2 = '1') => (
    <linearGradient id={id + name} x1="0" y1="0" x2={x2} y2={y2}>
      {stops.map(([offset, color, opacity = 1]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
    </linearGradient>
  )

  const eye = (cx) => (
    <g className="origin-center animate-blink [transform-box:fill-box]">
      <circle cx={cx} cy="105" r="17" fill={fill('iris')} />
      <circle cx={cx} cy="106" r="10" fill="#07110f" />
      <circle cx={cx + 6} cy="98" r="5.5" fill="#fff" />
      <circle cx={cx - 5} cy="112" r="2.4" fill="#fff" opacity=".75" />
    </g>
  )

  return (
    <svg viewBox="0 0 220 240" className={`group overflow-visible ${className}`} role="img" aria-label="Pip, the Universal Learning owl">
      <defs>
        {radial('body', '36%', '28%', '80%', [['0%', '#d8fff0'], ['34%', '#80edc4'], ['72%', '#3aae8a'], ['100%', '#14584a']])}
        {radial('wing', '35%', '20%', '95%', [['0%', '#8ff0cb'], ['55%', '#2f9b7b'], ['100%', '#0f473c']])}
        {radial('face', '42%', '30%', '75%', [['0%', '#ffffff'], ['70%', '#f1ece2'], ['100%', '#c9c2b4']])}
        {radial('belly', '45%', '25%', '80%', [['0%', '#fffdf6'], ['75%', '#e9e2d2'], ['100%', '#bdb6a6']])}
        {radial('iris', '45%', '70%', '70%', [['0%', '#4fd9ad'], ['55%', '#146353'], ['100%', '#082a24']])}
        {radial('halo', '50%', '50%', '50%', [['0%', '#ffd9a0', 0.55], ['100%', '#ffd9a0', 0]])}
        {linear('rim', [['0%', '#ffc98a', 0], ['100%', '#ffc98a', 0.95]], '1', '0')}
        {linear('beak', [['0%', '#ffd27a'], ['100%', '#e5772f']])}
        {linear('capTop', [['0%', '#3a4150'], ['100%', '#101218']], '1', '1')}
        {linear('capBand', [['0%', '#252a35'], ['100%', '#090a0e']])}
        {linear('gold', [['0%', '#ffe49a'], ['100%', '#dc9f22']])}
      </defs>

      <ellipse cx="110" cy="132" rx="118" ry="108" fill={fill('halo')} />

      {/* resting wing */}
      <path d="M47 124C16 140 14 188 36 211c18-11 28-38 27-70Z" fill={fill('wing')} />
      {/* waving wing */}
      <g className="origin-[170px_140px] animate-wave group-hover:[animation-play-state:paused]">
        <path d="M164 128c31-6 45-32 47-62-9 3-14 9-16 17-2-11-6-17-14-19 1 8 0 15-3 21-5-7-11-10-17-9 8 12 3 31-10 43Z" fill={fill('wing')} />
      </g>

      {/* body */}
      <path d="M110 52c51 0 72 40 72 91 0 53-27 84-72 84s-72-31-72-84c0-51 21-91 72-91Z" fill={fill('body')} />
      <path d="M150 66c22 16 32 44 32 77 0 40-16 68-42 79 17-20 25-47 25-80 0-32-4-57-15-76Z" fill={fill('rim')} opacity=".8" />

      {/* belly and feather marks */}
      <ellipse cx="110" cy="180" rx="44" ry="42" fill={fill('belly')} />
      <path d="M86 165q9 10 18 0m12 0q9 10 18 0M101 183q9 10 18 0M86 199q9 10 18 0m12 0q9 10 18 0" fill="none" stroke="#3aae8a" strokeWidth="3.5" strokeLinecap="round" opacity=".55" />

      {/* face */}
      <circle cx="78" cy="105" r="33" fill={fill('face')} />
      <circle cx="142" cy="105" r="33" fill={fill('face')} />
      {eye(80)}
      {eye(140)}
      <path d="M97 126q13-7 26 0-5 17-13 23-8-6-13-23Z" fill={fill('beak')} />
      <path d="M102 126q8-3 14-1" fill="none" stroke="#fff4cf" strokeWidth="2.5" strokeLinecap="round" />

      {/* graduation cap */}
      <path d="M74 45h72v27q-36-14-72 0Z" fill={fill('capBand')} />
      <path d="M110 8 192 39 110 70 28 39Z" fill={fill('capTop')} stroke="#697285" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M28 39v6l82 31 82-31v-6l-82 31Z" fill="#07080b" />
      <path d="M110 39q48 3 63 13v32" fill="none" stroke={fill('gold')} strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="110" cy="39" rx="7" ry="3.5" fill={fill('gold')} />
      <path d="M168 82h10l4 20q-9 5-18 0Z" fill={fill('gold')} />

      {/* feet over the ledge */}
      {[80, 140].map((x) => (
        <g key={x} stroke={fill('beak')} strokeWidth="10" strokeLinecap="round">
          <path d={`M${x - 11} 224v8M${x} 224v11M${x + 11} 224v8`} />
        </g>
      ))}
    </svg>
  )
}
