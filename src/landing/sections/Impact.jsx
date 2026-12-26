import { m } from 'framer-motion'
import { Building2, LayoutGrid, UserCheck, Users } from 'lucide-react'
import SectionArt from '../SectionArt'

// What a college gets. These describe the product, not measured results: keep them true to what it does.
const RESULTS = [
  { icon: Users, value: '3', title: 'Role-based portals', chart: 'roles', who: 'Students, teachers, admins', place: 'xl:left-0 xl:top-10' },
  { icon: LayoutGrid, value: '4', title: 'Daily jobs in one place', chart: 'modules', who: 'Courses, live classes, attendance and results', place: 'xl:left-[20.7%] xl:top-[350px] xl:z-10' },
  { icon: UserCheck, value: '75', suffix: '%', title: 'Attendance watch', chart: 'attendance', who: 'See who is below your minimum before exams', place: 'xl:left-[51.6%] xl:top-[193px]' },
  { icon: Building2, value: '1', title: 'Department to start', chart: 'rollout', who: 'Add more departments and campuses as you grow', place: 'xl:left-[72.2%] xl:top-0 xl:z-10', featured: true },
]

/* a cell that lights up in its turn; step is its place in the queue */
const Cell = ({ step, gap, className = '', style }) => (
  <span className={`animate-fill rounded-[2px] bg-mint-deep ${className}`} style={{ animationDelay: `${step * gap}ms`, ...style }} />
)
const count = (n) => Array.from({ length: n }, (_, i) => i)

const tag = 'text-center text-[11px] font-medium text-night/60 max-sm:text-[10px] max-[22rem]:text-[9px]'

/* One small picture per card, each explaining its number */
const CHARTS = {
  // who signs in
  roles: () => (
    <div className="grid h-full grid-cols-3 content-end gap-2 max-sm:gap-1">
      {['Students', 'Teachers', 'Admins'].map((role, i) => (
        <span key={role} className="flex flex-col gap-1.5">
          <Cell step={i} gap={600} className="h-7" />
          <span className={tag}>{role}</span>
        </span>
      ))}
    </div>
  ),
  // the daily work covered
  modules: () => (
    <div className="grid h-full grid-cols-4 content-end gap-1.5 max-sm:grid-cols-2 max-sm:gap-y-2">
      {['Courses', 'Classes', 'Attendance', 'Results'].map((name, i) => (
        <span key={name} className="flex flex-col gap-1.5 max-sm:gap-1">
          <Cell step={i} gap={450} className="h-7 max-sm:h-2.5" />
          <span className={tag}>{name}</span>
        </span>
      ))}
    </div>
  ),
  // students against the minimum: those under the line stand out
  attendance: () => (
    <div className="relative flex h-full items-end gap-1.5">
      {[92, 88, 97, 63, 84, 90, 71, 95, 82, 68, 89, 93].map((height, i) => (
        <Cell key={i} step={i} gap={110} className={`flex-1 ${height < 75 ? '!bg-warning' : ''}`} style={{ height: `${height}%` }} />
      ))}
      <span className="absolute inset-x-0 bottom-[75%] border-t border-dashed border-night/45" />
    </div>
  ),
  // one department first, then the rest of the campus
  rollout: () => (
    <div className="grid h-full grid-cols-8 content-end gap-1.5">
      {count(16).map((i) => <Cell key={i} step={i} gap={160} className="h-5" />)}
    </div>
  ),
}

// rounded card with the top right corner folded away
const SHAPE =
  '[clip-path:polygon(0_0,calc(100%-96px)_0,calc(100%-84px)_3px,calc(100%-75px)_10px,calc(100%-8px)_83px,calc(100%-2px)_92px,100%_104px,100%_100%,0_100%)] max-sm:[clip-path:polygon(0_0,calc(100%-56px)_0,calc(100%-49px)_2px,calc(100%-44px)_6px,calc(100%-5px)_48px,calc(100%-1px)_53px,100%_60px,100%_100%,0_100%)]'
const HOVER = 'group-hover:from-mint-deep group-hover:via-mint group-hover:to-aqua'

function Card({ icon: Icon, prefix, value, suffix, title, who, chart, featured }) {
  const Chart = CHARTS[chart]
  return (
    <div className="group h-full transition-transform duration-300 will-change-transform [filter:drop-shadow(0_14px_24px_rgb(21_22_26/0.08))] hover:-translate-y-1.5">
      <article
        className={`flex h-full min-h-[24rem] flex-col rounded-3xl p-6 max-sm:min-h-[17rem] max-sm:rounded-2xl max-sm:p-3.5 max-[22rem]:px-2.5 ${SHAPE} ${featured ? 'bg-[radial-gradient(90%_70%_at_100%_70%,color-mix(in_srgb,var(--color-mint)_22%,white),white)]' : 'bg-white'}`}
      >
        <Icon size={40} strokeWidth={1.5} className="shrink-0 text-mint-deep max-sm:size-7" aria-hidden />
        <div aria-hidden className="mt-5 h-14 shrink-0 max-sm:mt-4">
          <Chart />
        </div>
        <p
          className={`mt-auto bg-linear-to-br bg-clip-text pt-6 pb-5 text-[6.5rem] leading-[0.85] font-extrabold tracking-[-0.05em] text-transparent max-sm:pt-4 max-sm:pb-3 max-sm:text-[4rem] ${
            featured ? 'from-mint-deep via-mint to-aqua' : `from-night/10 via-night/10 to-night/10 ${HOVER}`
          }`}
        >
          {prefix && <span className="text-[0.5em]">{prefix}</span>}
          {value}
          <span className="text-[0.65em]">{suffix}</span>
        </p>
        <h3 className="max-w-[14ch] text-2xl leading-tight font-semibold tracking-tight max-sm:text-base">{title}</h3>
        <p className="mt-2 max-w-[28ch] text-[15px] leading-snug font-medium text-night/55 max-sm:text-xs">{who}</p>
      </article>
    </div>
  )
}

/* green gradient for the words that carry the headline */
const accent = 'bg-linear-to-r from-[#17694c] to-[#3fae85] bg-clip-text pb-[0.08em] text-transparent'

export default function Impact() {
  return (
    <section id="impact" className="relative scroll-mt-20 overflow-hidden rounded-b-[40px] bg-ink px-4 py-24 text-night sm:py-28">
      {/* a floor grid bending away, behind the cards */}
      <div aria-hidden className="absolute inset-x-0 top-24 h-[70%]">
        <SectionArt variant="climb" />
      </div>

      <div className="relative mx-auto max-w-[74rem]">
        <div className="text-center">
          <h2 className="mx-auto max-w-[60rem] font-display text-[clamp(1.875rem,4.2vw,3.5rem)] leading-[1.1] font-semibold tracking-[-0.025em] text-balance">
            Everything your <span className={accent}>college</span> needs, <span className="text-night/40">from the <span className={accent}>first class</span> to <span className={accent}>final results</span></span>
          </h2>
        </div>

        <ul className="relative mx-auto mt-12 grid max-w-2xl grid-cols-2 gap-5 max-sm:gap-2.5 max-sm:![zoom:1] xl:mt-8 xl:block xl:h-[734px] xl:max-w-[74rem] [zoom:0.8]">
          {RESULTS.map((result, i) => (
            <m.li
              key={result.title}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ delay: i * 0.1, duration: 0.55 }}
              className={`xl:absolute xl:h-[24rem] xl:w-[27.7%] ${result.place}`}
            >
              <Card {...result} />
            </m.li>
          ))}
        </ul>
      </div>
    </section>
  )
}
