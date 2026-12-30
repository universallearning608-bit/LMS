
const mint = 'rgb(111 240 189 / 0.55)'
const sky = 'rgb(86 204 242 / 0.4)'
const butter = 'rgb(242 201 76 / 0.34)'
const peach = 'rgb(242 153 74 / 0.26)'
const lilac = 'rgb(187 107 217 / 0.26)'

/* three colour washes per page */
export const washes = {
  '': [mint, sky, lilac],
  '/attendance': [mint, mint, sky],
  '/results': [sky, lilac, mint],
  '/messages': [sky, mint, lilac],
  '/certificates': [butter, lilac, mint],
  '/profile': [mint, sky, butter],
}

const range = (n) => Array.from({ length: n }, (_, i) => i)
/* one wavelength is 720 units and the drawing holds four */
const wave = (y, lift) => `M0 ${y}C180 ${y - lift} 180 ${y - lift} 360 ${y}S540 ${y + lift} 720 ${y}` +
  `S900 ${y - lift} 1080 ${y}S1260 ${y + lift} 1440 ${y}S1620 ${y - lift} 1800 ${y}S1980 ${y + lift} 2160 ${y}` +
  `S2340 ${y - lift} 2520 ${y}S2700 ${y + lift} 2880 ${y}`

function Ribbon({ className, stroke }) {
  return (
    <div className={`absolute left-0 w-[200%] ${className}`}>
      <svg viewBox="0 0 2880 320" preserveAspectRatio="none" fill="none" className={`size-full ${stroke}`}>
        {range(11).map((i) => <path key={i} d={wave(100 + i * 12, 90 - i * 6)} strokeWidth="1.25" vectorEffect="non-scaling-stroke" opacity={1 - i * 0.07} />)}
      </svg>
    </div>
  )
}

/* Home: flowing lines */
const Home = () => (
  <>
    <div className="absolute inset-0 mask-[linear-gradient(90deg,black,rgb(0_0_0/0.12)_32%,rgb(0_0_0/0.12)_68%,black)]">
      <Ribbon className="top-[8%] h-72" stroke="stroke-mint-deep/45" />
    </div>
    <Ribbon className="bottom-[-4%] h-80" stroke="stroke-night/10" />
  </>
)

/* Certificates: an award seal with rays */
const Certificates = () => (
  <>
    <div className="absolute -top-[60vmax] -right-[60vmax] size-[120vmax] rounded-full bg-[repeating-conic-gradient(rgb(242_201_76/0.22)_0_6deg,transparent_6deg_15deg)] mask-[radial-gradient(closest-side,black,transparent)]" />
    <div className="absolute right-[6%] bottom-[6%] w-56 opacity-80">
      <svg viewBox="0 0 120 150" className="w-full drop-shadow-[0_16px_14px_rgb(21_22_26/0.16)]">
        <path d="M40 80 24 140l20-10 12 18 8-60M80 80l16 60-20-10-12 18-8-60" className="fill-night" />
        <g style={{ fill: 'var(--color-rotation-1)' }}>{range(4).map((i) => <rect key={i} x="20" y="15" width="80" height="80" rx="10" transform={`rotate(${i * 22.5} 60 55)`} />)}</g>
        <circle cx="60" cy="55" r="32" className="fill-white" />
        <path d="m45 56 10 10 20-22" fill="none" className="stroke-mint-deep" strokeWidth="7" strokeLinecap="round" />
      </svg>
    </div>
  </>
)

/* Profile: rings around the corner */
const Profile = () => ['size-[24rem] -right-[12rem] -bottom-[12rem]', 'size-[36rem] -right-[18rem] -bottom-[18rem]', 'size-[48rem] -right-[24rem] -bottom-[24rem]'].map((ringSize) => (
  <span key={ringSize} className={`absolute rounded-full border-2 border-mint-deep/35 ${ringSize}`} />
))

const scenes = {
  '': Home,
  '/certificates': Certificates, '/profile': Profile,
}

export default function Scene({ page }) {
  const Current = scenes[page] ?? Home
  return <Current />
}
