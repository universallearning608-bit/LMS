import { m } from 'framer-motion'
import { BadgeCheck, BookOpen, CalendarDays, ChartNoAxesColumn, ChevronDown, ClipboardList, LayoutDashboard, ListChecks, Plus, ShieldCheck, UserCheck, Video } from 'lucide-react'
import SectionArt from '../SectionArt'
import { demoUrl } from '../site'

/* Every name and figure in this section is sample data. */
const courses = [['Data Structures', 80], ['Database Systems', 72], ['Operating Systems', 47]]
const week = [['Mon', 34], ['Tue', 24], ['Wed', 70], ['Thu', 16], ['Fri', 58], ['Sat', 26], ['Sun', 36]]
const totals = [['Students enrolled', '1,248'], ['Present today', '1,124'], ['Yet to be marked', '36']]
/* the daily work a college would run on the platform: list only what the product does */
const capabilities = [
  ['Courses', BookOpen], ['Live classes', Video], ['Attendance', UserCheck], ['Assignments', ClipboardList], ['Quizzes', ListChecks],
  ['Results', ChartNoAxesColumn], ['Timetables', CalendarDays], ['Approvals', BadgeCheck], ['Role-based access', ShieldCheck], ['Dashboards', LayoutDashboard],
]

/* Wires from the outer cards to the centre, in the stage's 1380 x 820 drawing space */
const wires = [
  { d: 'M280 292H418L650 424', dot: [465, 319] },
  { d: 'M1100 292H962L730 424', dot: [915, 319] },
  { d: 'M420 556H492L652 440', dot: [591, 484] },
  { d: 'M960 556H888L728 440', dot: [789, 484] },
  { d: 'M690 582V628', dot: [690, 603] },
]

/* fine film grain: breaks up colour banding and takes the "digital" edge off the glows */
const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`

/* soft light in the stage, strongest behind the hub: [position and size, colour, drift delay] */
const glows = [
  ['left-[24%] top-[26%] h-[62%] w-[52%]', 'rgb(52 190 140 / 0.42)', '0s'],
  ['-left-[14%] top-[48%] h-[70%] w-[52%]', 'rgb(18 122 112 / 0.5)', '-6s'],
  ['-right-[12%] top-[20%] h-[66%] w-[48%]', 'rgb(34 128 150 / 0.34)', '-12s'],
  ['left-[30%] top-[78%] h-[48%] w-[44%]', 'rgb(132 224 160 / 0.26)', '-9s'],
]

function Aurora() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {glows.map(([place, colour, delay]) => (
        <span key={place} className={`absolute animate-[aurora_18s_ease-in-out_infinite] rounded-full motion-reduce:animate-none ${place}`} style={{ background: `radial-gradient(closest-side, ${colour}, transparent)`, animationDelay: delay }} />
      ))}
      <span className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_42%,transparent_45%,rgb(2_6_5/0.72)_100%)]" />
      <span className="absolute inset-0 opacity-[0.13] mix-blend-overlay" style={{ backgroundImage: grain }} />
    </div>
  )
}

const fadeDown = '[mask-image:linear-gradient(180deg,black_70%,transparent)]'

/* A dark screen in a glass frame. Sizes are in em so the whole stage scales together. */
function Panel({ className = '', children }) {
  return (
    <div className={`rounded-[1.9em] border border-white/40 bg-white/15 p-[1em] shadow-[0_2em_5em_-2em_rgb(0_0_0/0.6)] ${fadeDown} ${className}`}>
      <div className="h-full overflow-hidden rounded-[1.2em] bg-bg p-[1.6em] text-left text-ink">{children}</div>
    </div>
  )
}

function TopCourses() {
  return (
    <Panel className="h-full">
      <div className="flex items-center justify-between gap-[1em]">
        <p className="text-[1.7em] font-medium tracking-tight">Course completion by subject</p>
        <span className="rounded-[0.6em] border border-ink/15 px-[0.8em] py-[0.35em] text-[1em] text-ink/70">View all</span>
      </div>
      <div className="mt-[1.6em] flex items-center gap-[2em]">
        <ul className="flex-1 space-y-[1.8em]">
          {courses.map(([name, value]) => (
            <li key={name}>
              <p className="flex items-center gap-[0.8em] text-[1.25em]">
                {name}
                <span className="flex-1 border-t border-dashed border-ink/25" />
                <span className="tabular-nums">{value}%</span>
              </p>
              <div className="relative mt-[0.7em] h-[2.6em]">
                <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,color-mix(in_srgb,var(--color-ink)_14%,transparent)_0_2px,transparent_2px_6px)]" />
                <div className="absolute inset-y-0 left-0 bg-[repeating-linear-gradient(90deg,var(--color-mint)_0_2px,transparent_2px_6px)]" style={{ width: `${value}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <div className="relative size-[11em] shrink-0 rounded-full border border-ink/10 bg-ink/4">
          <div className="absolute inset-0 rounded-full bg-[conic-gradient(color-mix(in_srgb,var(--color-mint)_45%,transparent)_0_22%,transparent_0)] [mask-image:radial-gradient(transparent_45%,black_46%)]" />
          <div className="absolute inset-[0.9em] rounded-full bg-[repeating-conic-gradient(color-mix(in_srgb,var(--color-ink)_28%,transparent)_0_1deg,transparent_1deg_9deg)] [mask-image:radial-gradient(transparent_62%,black_63%)]" />
          <div className="absolute inset-[3em] rounded-full bg-ink/15 ring-[1em] ring-ink/5" />
          <div className="absolute inset-[5.1em] rounded-full bg-mint" />
        </div>
      </div>
    </Panel>
  )
}

function Submissions() {
  return (
    <Panel className="h-full">
      <div className="flex items-center justify-between gap-[1em]">
        <p className="text-[1.7em] font-medium tracking-tight">Assignment submissions</p>
        <span className="flex items-center gap-[0.8em] rounded-[0.7em] border border-ink/15 bg-ink/5 px-[0.9em] py-[0.45em] text-[1.15em]">This week <ChevronDown className="size-[1.1em]" /></span>
      </div>
      <div className="mt-[2em] flex h-[18em] gap-[1.6em]">
        {week.map(([day, value]) => {
          const active = day === 'Wed'
          return (
            <div key={day} className="flex flex-1 flex-col items-center gap-[0.8em]">
              <div className="relative w-[2.6em] flex-1">
                {/* empty tube behind each bar */}
                <div className="absolute inset-0 rounded-[50%/0.7em] bg-linear-to-b from-ink/7 to-transparent" />
                <div
                  className={`absolute inset-x-0 bottom-0 rounded-b-[0.6em] ${active ? 'bg-linear-to-r from-mint-deep via-aqua to-mint-deep shadow-[0_0_3em_-0.4em_var(--color-mint)]' : 'bg-linear-to-r from-ink/8 via-ink/22 to-ink/8'}`}
                  style={{ height: `${value}%` }}
                >
                  <span className={`absolute -top-[0.5em] h-[1em] w-full rounded-[50%] border ${active ? 'border-white/70 bg-mint-deep' : 'border-ink/25 bg-night'}`} />
                </div>
                {active && (
                  <div className="absolute bottom-[calc(70%+1.2em)] left-1/2 -translate-x-1/2 rounded-[0.6em] border border-ink/15 bg-night px-[0.9em] py-[0.5em] whitespace-nowrap">
                    <p className="text-[1em] text-ink/55">Wednesday</p>
                    <p className="text-[1.1em]">Submissions: 229</p>
                  </div>
                )}
              </div>
              <span className={`text-[1.05em] ${active ? 'text-ink' : 'text-ink/45'}`}>{day}</span>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function Attendance() {
  return (
    <Panel className="h-full">
      <p className="text-[1.4em] font-medium tracking-tight">Today's attendance</p>
      <dl className="mt-[0.6em] space-y-[0.1em]">
        {totals.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between">
            <dt className="text-[1.1em] text-ink/65">{label}</dt>
            <dd className="text-[1.55em] tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-[0.6em] flex items-center gap-[2em]">
        <p className="shrink-0 text-[2.4em] leading-none font-medium">91%<span className="ml-[0.4em] align-top text-[0.4em] text-ink/55">this term</span></p>
        <svg viewBox="0 0 320 60" preserveAspectRatio="none" className="h-[3.6em] min-w-0 flex-1" fill="none">
          <path d="M0 48H36V36H72V42H108V20H150V14H188V30H224V22H262V8H292V28H320" stroke="var(--color-mint)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </Panel>
  )
}

const chip = 'rounded-[1.1em] border border-white/15 bg-linear-to-b from-bg/80 to-bg/40 shadow-[0_1.5em_3em_-2em_black]'
const enter = (delay, y = 30) => ({
  initial: { opacity: 0, y },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { delay, duration: 0.7 },
})

export default function Intelligence() {
  return (
    <section id="intelligence" className="-mt-10 max-sm:pt-10 scroll-mt-20 bg-white px-3 pt-[3.25rem] text-center sm:px-6">
      <div className="mx-auto max-w-[1380px] [container-type:inline-size] max-sm:hidden">
        {/* font-size is 1/138 of the stage width, so every em below scales with the design */}
        <div className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(180deg,#080d0d_0%,#0a1614_45%,#0b1b17_100%)] px-5 pt-16 pb-10 text-[min(10px,2.3vw)] lg:aspect-[1380/890] lg:p-0 lg:text-[0.7246cqw]">
          <Aurora />
          <div aria-hidden className="absolute inset-0 opacity-60"><SectionArt variant="orbit" /></div>
          <m.div {...enter(0, 18)} className="relative lg:pt-[4em]">
            <h2 className="mx-auto max-w-[16ch] bg-linear-to-b from-white from-45% to-mint/80 bg-clip-text pb-[0.08em] font-display text-[clamp(2.5rem,11vw,3.5rem)] leading-[1.06] tracking-[-0.01em] text-balance text-transparent lg:text-[8.6em]">
              Know What Needs Action This Semester
            </h2>
            <p className="mx-auto mt-4 max-w-[34em] text-[15px] leading-relaxed text-ink/80 text-balance lg:mt-[0.8em] lg:text-[1.7em]">
              Low attendance, pending assignments and weak subjects in one view, so your faculty can act before the exams.
            </p>
          </m.div>

          <svg aria-hidden viewBox="0 0 1380 820" preserveAspectRatio="xMidYMin meet" className="absolute inset-0 size-full max-lg:hidden" fill="none">
            {wires.map(({ d, dot: [cx, cy] }, i) => (
              <g key={d}>
                <path d={d} stroke="white" strokeOpacity="0.45" />
                {/* a short pulse of light travelling towards the centre */}
                <path d={d} pathLength="100" stroke="var(--color-aqua)" strokeWidth="2" strokeLinecap="round" strokeDasharray="6 100" className="motion-reduce:hidden">
                  <animate attributeName="stroke-dashoffset" from="6" to="-100" dur="3.2s" begin={`${i * 0.55}s`} repeatCount="indefinite" />
                </path>
                <circle cx={cx} cy={cy} r="3.5" fill="white" />
              </g>
            ))}
          </svg>

          <div aria-hidden className={`absolute top-[25.5em] left-[12em] grid h-[8.4em] w-[16em] content-center justify-items-start gap-[0.4em] px-[1.2em] max-lg:hidden ${chip}`}>
            <Plus className="size-[2em] justify-self-center text-ink/70" strokeWidth={1.2} />
            <span className="text-[1.6em] text-ink/80">New course</span>
          </div>
          <div aria-hidden className={`absolute top-[25.5em] right-[11.6em] grid h-[8.4em] w-[16em] place-items-center max-lg:hidden ${chip}`}>
            <span className="text-[1.8em] tracking-wide">CSE, Semester 5</span>
          </div>

          {/* centre hub, with the two actions under it */}
          <div className="relative z-10 mt-10 flex flex-col items-center lg:absolute lg:top-[33.2em] lg:left-1/2 lg:mt-0 lg:-translate-x-1/2">
            <div className="rounded-full border border-white/30 p-[1.6em] max-sm:hidden">
              <div className="relative grid size-[15em] place-items-center overflow-hidden rounded-full border border-mint/35 bg-[radial-gradient(120%_105%_at_50%_8%,#8ff0cb_0%,#2f9a75_24%,#14503f_52%,#0a2b23_78%,#1d6a52_100%)] shadow-[0_0_2em_-0.2em_rgb(111_240_189/0.45),0_0_7em_0_rgb(79_195_154/0.35),inset_0_0.15em_0.3em_rgb(255_255_255/0.55),inset_0_-1.2em_2.4em_-0.8em_rgb(143_240_203/0.55),inset_0_0_2.6em_rgb(3_20_15/0.45)]">
                <span aria-hidden className="absolute inset-x-[16%] top-[4%] h-[36%] rounded-full bg-linear-to-b from-white/30 to-transparent blur-[0.4em]" />
                <span className="relative text-[max(14px,1.5em)] font-medium [text-shadow:0_0_0.6em_var(--color-bg)]">At a glance</span>
              </div>
            </div>
            <div className="mt-[1.4em] flex flex-wrap items-center justify-center gap-x-[1.8em] gap-y-3 lg:rounded-full lg:bg-bg/45 lg:p-[0.5em] lg:pr-[1.6em] lg:whitespace-nowrap">
              <a href={demoUrl} className="rounded-full bg-mint px-[1.3em] py-[0.55em] text-[max(14px,1.55em)] font-semibold text-night transition-colors hover:bg-aqua focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Request a demo</a>
              <a href="#core-features" className="text-[max(14px,1.55em)] underline underline-offset-4 hover:text-mint">See the features</a>
            </div>
          </div>

          {/* the three screens */}
          <div aria-hidden className="mt-10 space-y-5 lg:mt-0 lg:space-y-0">
            <m.div {...enter(0.1)} className="lg:absolute lg:top-[40em] lg:left-[5em] lg:h-[32em] lg:w-[39em]">
              <div className="h-full lg:[transform:perspective(120em)_rotateY(22deg)]"><TopCourses /></div>
            </m.div>
            <m.div {...enter(0.2)} className="lg:absolute lg:top-[40em] lg:right-[5em] lg:h-[32em] lg:w-[39em]">
              <div className="h-full lg:[transform:perspective(120em)_rotateY(-22deg)]"><Submissions /></div>
            </m.div>
            <m.div {...enter(0.3)} className="max-lg:hidden lg:absolute lg:top-[62.8em] lg:left-[49em] lg:h-[24.5em] lg:w-[40em]">
              <div className="h-full origin-top [transform:perspective(80em)_rotateX(24deg)]"><Attendance /></div>
            </m.div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-20 max-sm:py-12">
        <ul aria-label="What the platform handles" className="grid grid-cols-2 gap-x-6 gap-y-10 max-sm:gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {capabilities.map(([name, Icon]) => (
            <li key={name} className="flex items-center justify-center gap-2 text-base font-semibold tracking-tight whitespace-nowrap text-night/80 transition-colors hover:text-mint-deep sm:text-lg max-sm:justify-start max-sm:rounded-2xl max-sm:border max-sm:border-mint-deep/25 max-sm:bg-linear-to-br max-sm:from-white max-sm:to-mint/15 max-sm:p-2.5 max-sm:text-[14px] max-sm:leading-tight max-sm:whitespace-normal max-sm:text-left max-sm:text-night max-sm:max-[359px]:gap-1.5 max-sm:max-[359px]:p-2 max-sm:max-[359px]:text-[12px] max-sm:shadow-[0_10px_24px_-18px_rgb(15_16_20/0.45)]">
              <span className="shrink-0 max-sm:grid max-sm:size-10 max-sm:place-items-center max-sm:rounded-xl max-sm:bg-night max-sm:text-mint max-sm:max-[359px]:size-8">
                <Icon size={22} strokeWidth={2.2} className="max-sm:size-5" aria-hidden />
              </span>
              {name}
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-12 max-sm:mt-6 max-w-lg text-sm leading-relaxed text-night/60 text-balance">
          One platform for the daily work of schools, colleges and universities.<span className="max-sm:hidden"> Screens above show sample data.</span>
        </p>
      </div>
    </section>
  )
}
