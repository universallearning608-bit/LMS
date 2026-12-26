
const mint = 'rgb(111 240 189 / 0.55)'
const sky = 'rgb(86 204 242 / 0.4)'
const butter = 'rgb(242 201 76 / 0.34)'
const peach = 'rgb(242 153 74 / 0.26)'
const lilac = 'rgb(187 107 217 / 0.26)'

/* three colour washes per page */
export const washes = {
  '': [mint, sky, lilac],
  '/timetable': [sky, mint, butter],
  '/assignments': [butter, peach, mint],
  '/exams': [lilac, sky, peach],
  '/attendance': [mint, mint, sky],
  '/results': [sky, lilac, mint],
  '/messages': [sky, mint, lilac],
  '/fees': [butter, mint, peach],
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

/* objects placed around the edges, each tilted a little differently */
const spots = ['top-[14%] right-[3%] w-40', 'bottom-[8%] left-[4%] w-48', 'bottom-[18%] right-[14%] w-32', 'top-[46%] left-[1%] w-24', 'bottom-[2%] right-[42%] w-28']
const tilts = ['rotate-6', '-rotate-6', 'rotate-3', '-rotate-3', 'rotate-12']
const Scattered = ({ items, className = '' }) => items.map((item, i) => (
  <div key={spots[i]} className={`absolute ${spots[i]} ${tilts[i]} ${className}`}>{item}</div>
))

/* Home: flowing lines */
const Home = () => (
  <>
    <div className="absolute inset-0 mask-[linear-gradient(90deg,black,rgb(0_0_0/0.12)_32%,rgb(0_0_0/0.12)_68%,black)]">
      <Ribbon className="top-[8%] h-72" stroke="stroke-mint-deep/45" />
    </div>
    <Ribbon className="bottom-[-4%] h-80" stroke="stroke-night/10" />
  </>
)

/* Timetable: a clock */
const Timetable = () => (
  <svg viewBox="-100 -100 200 200" fill="none" className="absolute top-12 left-[55%] w-72 -translate-x-1/2 max-sm:left-[92%] max-sm:w-48 max-sm:opacity-50">
    <circle r="96" className="fill-white/50 stroke-night/15" />
    <circle r="80" className="stroke-mint-deep/40" strokeDasharray="1 7.38" strokeWidth="5" />
    {range(12).map((i) => <path key={i} d="M0-92v10" transform={`rotate(${i * 30})`} className="stroke-night/30" strokeWidth={i % 3 ? 1.5 : 3} />)}
    <g><path d="M0 0 34-30" className="stroke-night/40" strokeWidth="5" strokeLinecap="round" /></g>
    <g><path d="M0 12V-70" className="stroke-mint-deep" strokeWidth="2" strokeLinecap="round" /></g>
    <circle r="4" className="fill-night" />
  </svg>
)

/* Tasks: ruled paper, with sheets ticked off */
const Sheet = () => (
  <svg viewBox="0 0 100 126" className="w-full drop-shadow-[0_14px_14px_rgb(21_22_26/0.12)]">
    <path d="M6 4h66l22 22v96H6z" className="fill-white" />
    <path d="M72 4v22h22" className="fill-night/10" />
    {[46, 66, 86].map((y, i) => (
      <g key={y}>
        <rect x="18" y={y - 6} width="11" height="11" rx="3" className="fill-mint/40" />
        <path d={`m20 ${y} 3 3 6-7`} fill="none" className="stroke-night" strokeWidth="2" />
        <path d={`M36 ${y}h44`} className="stroke-night/20" strokeWidth="4" strokeLinecap="round" />
      </g>
    ))}
  </svg>
)
const Assignments = () => (
  <>
    <div className="absolute inset-0 bg-[repeating-linear-gradient(transparent_0_33px,rgb(86_204_242/0.28)_33px_34px)]" />
    <div className="absolute inset-y-0 left-4 w-px bg-danger/60 lg:left-12" />
    <Scattered className="opacity-80" items={[<Sheet key="a" />, <Sheet key="b" />, <Sheet key="c" />]} />
  </>
)

/* Exams: a marked answer sheet and a stopwatch */
const Exams = () => (
  <>
    {['left-[2%] bottom-[3%]', 'right-[2%] bottom-[6%]'].map((place, side) => (
      <div key={place} className={`absolute grid grid-cols-4 gap-3 ${place}`}>
        {range(40).map((i) => {
          const marked = i % 4 === (Math.floor(i / 4) * 3 + side) % 4
          return <span key={i} className={`size-5 rounded-full border-2 border-night/15 ${marked ? 'bg-night/45' : ''}`} />
        })}
      </div>
    ))}
    <svg viewBox="-60 -70 120 140" fill="none" className="absolute bottom-[4%] left-[42%] w-52 opacity-70">
      <path d="M-12-66h24M0-66v14M36-40l9-9" className="stroke-night/40" strokeWidth="6" strokeLinecap="round" />
      <circle r="52" className="fill-white/70 stroke-night/25" strokeWidth="4" />
      <circle r="40" className="stroke-mint-deep" strokeWidth="6" pathLength="1" strokeDasharray="0.75 1" transform="rotate(-90)" />
      <g><path d="M0 0v-32" className="stroke-night" strokeWidth="3" strokeLinecap="round" /></g>
    </svg>
  </>
)

/* Attendance: a register of days marked present */
const Attendance = () => (
  <>
    {['left-[1%] bottom-[4%]', 'right-[1%] top-[16%]'].map((place, side) => (
      <div key={place} className={`absolute grid grid-cols-7 gap-2 ${place}`}>
        {range(35).map((i) => (
          <span key={i} className={`grid size-8 place-items-center rounded-lg border border-night/8 ${(i + side) % 11 === 5 ? 'bg-rotation-2/35' : 'bg-white/50'}`}>
            {(i + side) % 11 !== 5 && (
              <svg viewBox="0 0 16 16" className="size-full rounded-lg bg-mint/45">
                <path d="m4.5 8.5 2.5 2.5 5-6" fill="none" className="stroke-night" strokeWidth="1.5" />
              </svg>
            )}
          </span>
        ))}
      </div>
    ))}
  </>
)

/* Results: marks climbing */
const Results = () => (
  <>
    <div className="absolute inset-x-0 bottom-0 h-[55%] bg-[repeating-linear-gradient(transparent_0_55px,rgb(21_22_26/0.07)_55px_56px)]" />
    <div className="absolute inset-x-0 bottom-0 flex h-[48%] items-end justify-between gap-3 px-6 opacity-60">
      {[22, 34, 28, 46, 40, 58, 50, 68, 62, 80, 74, 94].map((h, i) => (
        <span key={i} className="w-full rounded-t-2xl bg-linear-to-t from-mint/10 to-mint/80" style={{ height: `${h}%` }} />
      ))}
    </div>
    <svg viewBox="0 0 1000 300" preserveAspectRatio="none" fill="none" className="absolute inset-x-0 bottom-[8%] h-[46%] w-full">
      <path d="M0 260 110 225 200 240 320 170 420 190 540 120 660 140 780 80 890 95 1000 30" vectorEffect="non-scaling-stroke" className="stroke-night/45" strokeWidth="2.5" />
    </svg>
  </>
)

/* Messages: conversation bubbles around the edges */
const bubbles = [
  'top-[14%] right-[3%]', 'top-[40%] left-[2%]', 'bottom-[30%] right-[8%]', 'bottom-[16%] left-[6%]',
  'bottom-[5%] left-[30%]', 'bottom-[12%] left-[55%]', 'bottom-[4%] right-[5%]',
]
const Messages = () => bubbles.map((place, i) => (
  <div key={place} className={`absolute flex h-14 items-center justify-center gap-1.5 rounded-3xl shadow-[0_12px_24px_-12px_rgb(21_22_26/0.3)] ${place} ${i % 3 ? 'w-28 rounded-bl-md bg-white' : 'w-36 rounded-br-md bg-mint/70'}`}>
    {range(3).map((d) => <span key={d} className="size-2.5 rounded-full bg-night/35" />)}
  </div>
))

/* Fees: coins and receipts */
const Coin = () => (
  <svg viewBox="0 0 100 100" className="w-full drop-shadow-[0_14px_12px_rgb(21_22_26/0.16)]">
    <circle cx="50" cy="50" r="46" style={{ fill: 'var(--color-rotation-1)' }} />
    <circle cx="50" cy="50" r="35" fill="none" className="stroke-white/70" strokeWidth="3" />
    <text x="50" y="66" textAnchor="middle" fontSize="46" fontWeight="700" className="fill-night/70">₹</text>
  </svg>
)
const Receipt = () => (
  <svg viewBox="0 0 80 110" className="w-full drop-shadow-[0_14px_12px_rgb(21_22_26/0.14)]">
    <path d="M6 4h68v102l-8.500-6-8.500 6-8.500-6-8.500 6-8.500-6-8.500 6-8.500-6-8.500 6z" className="fill-white" />
    <path d="M18 24h44M18 40h30M18 54h38M18 68h24" className="stroke-night/20" strokeWidth="5" strokeLinecap="round" />
    <path d="M18 84h44" className="stroke-mint-deep" strokeWidth="6" strokeLinecap="round" />
  </svg>
)
const Fees = () => <Scattered className="opacity-75" items={[<Coin key="a" />, <Receipt key="b" />, <Coin key="c" />, <Coin key="d" />, <Receipt key="e" />]} />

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
  '': Home, '/timetable': Timetable, '/assignments': Assignments, '/exams': Exams,
  '/attendance': Attendance, '/results': Results, '/messages': Messages, '/fees': Fees,
  '/certificates': Certificates, '/profile': Profile,
}

export default function Scene({ page }) {
  const Current = scenes[page] ?? Home
  return <Current />
}
