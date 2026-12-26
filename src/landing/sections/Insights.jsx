import { m } from 'framer-motion'
import { Activity, LayoutGrid, TrendingUp, UsersRound } from 'lucide-react'
import Beams from '../Beams'
import LogoMark from '../LogoMark'
import Pill from './Pill'

const menu = ['Overview', 'Classes', 'Students', 'Attendance', 'Assessments', 'Reports', 'Settings']
const totals = [['1,240', 'Students', '+2.5%'], ['68', 'Teachers', '+4.1%'], ['91%', 'Attendance', '+1.8%'], ['74%', 'Class average', '+3.2%']]
const subjects = [['Physics', 82], ['Mathematics', 76], ['Chemistry', 68], ['English', 88]]

const features = [
  [Activity, 'Live class metrics', 'See attendance, submissions and averages as they come in.'],
  [TrendingUp, 'Early warning signs', 'Spot falling attendance or missed work before the term ends.'],
  [UsersRound, 'Teacher activity', 'Follow what has been taught, set and marked across classes.'],
  [LayoutGrid, 'A view for each role', 'Students, teachers and administrators see what matters to them.'],
]

function Screen() {
  return (
    <div className="grid grid-cols-[11rem_1fr] overflow-hidden rounded-[24px] bg-white text-night">
      <div className="border-r border-night/8 p-5">
        <p className="flex items-center gap-2 font-semibold"><LogoMark className="size-5" />Learnivora</p>
        <ul className="mt-6 space-y-1 text-[13px]">
          {menu.map((item, i) => (
            <li key={item} className={`rounded-lg px-3 py-2 ${i === 0 ? 'bg-mint-deep/15 font-semibold' : 'text-night/60'}`}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="bg-night/3 p-6">
        <div className="grid grid-cols-4 gap-3">
          {totals.map(([value, label, change]) => (
            <div key={label} className="rounded-2xl bg-white p-4">
              <p className="text-2xl font-semibold tracking-tight">{value}</p>
              <p className="mt-1 flex justify-between text-[11px] text-night/55">{label}<span className="rounded-full bg-mint-deep/15 px-1.5 font-medium">{change}</span></p>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-[1.6fr_1fr] gap-3">
          <div className="rounded-2xl bg-white p-5">
            <p className="text-sm font-semibold">Average score by week</p>
            <svg viewBox="0 0 100 50" preserveAspectRatio="none" className="mt-4 h-44 w-full">
              {[10, 22, 34, 46].map((y) => <path key={y} d={`M0 ${y}H100`} className="stroke-night/8" vectorEffect="non-scaling-stroke" />)}
              <path d="M0 42L9 39L16 40L24 33L33 34L41 27L49 29L58 22L66 23L74 17L83 19L91 10L100 8" fill="none" className="stroke-mint-deep" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <div className="rounded-2xl bg-white p-5">
            <p className="text-sm font-semibold">Subjects</p>
            <ul className="mt-4 space-y-3.5">
              {subjects.map(([name, value]) => (
                <li key={name} className="text-xs">
                  <p className="mb-1 flex justify-between"><span>{name}</span><span className="font-semibold">{value}%</span></p>
                  <div className="h-1.5 rounded-full bg-night/8"><div className="h-full rounded-full bg-mint-deep" style={{ width: `${value}%` }} /></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Insights() {
  return (
    <section id="insights" className="scroll-mt-20 overflow-hidden bg-night text-night">
      {/* light at the top that has turned to night by the time the screen ends */}
      <div className="relative" style={{ background: 'linear-gradient(180deg, var(--color-ink) 18%, color-mix(in srgb, var(--color-mint-deep) 45%, var(--color-night)) 62%, var(--color-night) 100%)' }}>
      <Beams className="top-24 h-[30rem]" />

      <div className="relative mx-auto grid max-w-6xl items-end gap-5 px-5 pt-24 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
        <div>
          <Pill>Our platform</Pill>
          <h2 className="mt-5 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.08] tracking-[-0.01em]">
            Your campus,<br />seen clearly
          </h2>
        </div>
        <p className="max-w-sm leading-relaxed text-night/60 lg:justify-self-end">
          A current view of the whole institution, from today’s attendance to this term’s results.
        </p>
      </div>

      {/* the screen, laid back in space and falling into shadow */}
      <div className="relative mt-6 h-[19rem] overflow-hidden sm:h-[28rem] lg:h-[34rem]" role="img" aria-label="Sample Learnivora dashboard with student, teacher, attendance and score figures">
        <div aria-hidden className="absolute top-8 left-1/2 w-[60rem] origin-top -translate-x-1/2 scale-[0.55] sm:scale-[0.8] lg:scale-100">
          <m.div initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.8 }}>
            <div className="rounded-[28px] lg:ml-24 shadow-[-18px_18px_0_-4px_rgb(21_22_26/0.55),-36px_36px_0_-10px_rgb(21_22_26/0.3),0_40px_80px_rgb(0_0_0/0.5)] [transform:perspective(1800px)_rotateX(38deg)_rotateZ(-12deg)]">
              <Screen />
            </div>
          </m.div>
        </div>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-b from-transparent via-night/70 to-night" />
      </div>
      </div>

      <ul className="relative mx-auto grid max-w-6xl gap-10 px-5 pt-6 pb-24 text-ink sm:grid-cols-2 lg:grid-cols-4">
        {features.map(([Icon, title, text]) => (
          <li key={title}>
            <Icon size={28} strokeWidth={1.5} className="text-mint" aria-hidden />
            <h3 className="mt-6 text-lg font-semibold tracking-tight">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/55">{text}</p>
          </li>
        ))}
      </ul>
      <p className="relative pb-6 text-center text-xs text-ink/40">Figures shown are sample data.</p>
    </section>
  )
}
