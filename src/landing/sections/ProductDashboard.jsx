import { m } from 'framer-motion'
import { Bell, BookOpen, ChartNoAxesColumn, ClipboardList, GraduationCap, LayoutDashboard, MicVocal, Presentation, Search, Settings, Video } from 'lucide-react'
import Logo from '../Logo'

/* The admin's "today on campus" screen shown on the landing page. All names and figures are sample data. */
const menu = [
  ['Overview', [['Dashboard', LayoutDashboard], ['Courses', BookOpen], ['Live classes', Video, '3'], ['Assignments', ClipboardList, '12']]],
  ['People', [['Students', GraduationCap], ['Teachers', Presentation]]],
  ['Records', [['Results', ChartNoAxesColumn], ['Settings', Settings]]],
]

/* one colour per subject, used by the timetable and the course cards */
const subjects = {
  Physics: 'var(--color-rotation-3)',
  Maths: 'var(--color-rotation-1)',
  Chemistry: 'var(--color-rotation-2)',
  English: 'var(--color-rotation-4)',
}
const tint = (subject, amount) => `color-mix(in srgb, ${subjects[subject]} ${amount}%, white)`

const summary = [['1,124', 'students'], ['91%', 'present today'], ['32', 'live classes']]

const tasks = [
  ['14 lab reports to grade', 'Physics XI-B, due Friday', 'Grade'],
  ['6 students under 75% attendance', 'Parents not yet informed', 'View'],
  ['Unit 3 quiz closes at 6 PM', '31 of 38 have submitted', 'Remind'],
  ['New course: Statistics XII', 'Waiting for your approval', 'Review'],
]

/* the day runs 9 to 3; lessons are [subject, start, end] in hours */
const DAY_START = 9
const DAY_HOURS = 6
const NOW = 11 + 10 / 60
const at = (hour) => `${((hour - DAY_START) / DAY_HOURS) * 100}%`
const timetable = [
  ['X-A', [['English', 9, 10], ['Physics', 10, 11], ['Maths', 11.5, 12.5], ['Chemistry', 13, 14]]],
  ['XI-B', [['Maths', 9.25, 10.25], ['Physics', 10.75, 11.75], ['English', 12.25, 13.25], ['Chemistry', 14, 15]]],
  ['XII-A', [['Chemistry', 9, 10.25], ['Maths', 10.5, 11.75], ['Physics', 13, 14.5]]],
]

/* course, subject, chapter, lessons taught, lessons in the course, note, behind plan */
const courses = [
  ['Physics XI', 'Physics', 'Laws of motion', 7, 11, 'Quiz average 74%'],
  ['Maths X', 'Maths', 'Quadratic equations', 9, 13, 'Quiz average 81%'],
  ['Chemistry XI', 'Chemistry', 'Chemical bonding', 4, 12, '2 lessons behind plan', true],
]

const panel = 'rounded-2xl border border-night/7 bg-white shadow-[0_1px_2px_rgb(21_22_26/0.04),0_12px_28px_-20px_rgb(21_22_26/0.25)]'
const deep = { background: 'linear-gradient(180deg, color-mix(in srgb, var(--color-mint-deep) 16%, var(--color-bg)), var(--color-bg))' }
const board = { background: 'radial-gradient(130% 100% at 20% 0%, color-mix(in srgb, var(--color-mint-deep) 34%, var(--color-bg)), color-mix(in srgb, var(--color-mint-deep) 10%, var(--color-bg)) 75%)' }

/* two trolleys pushing each other: the slide on screen in the live class */
function Slide() {
  return (
    <svg viewBox="0 0 260 92" className="h-full w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 78H252" stroke="#f4f3f1" strokeOpacity="0.3" strokeWidth="1.5" />
      <g stroke="#f4f3f1" strokeWidth="1.8">
        <rect x="76" y="36" width="52" height="32" rx="4" />
        <rect x="132" y="36" width="52" height="32" rx="4" />
        {[88, 116, 144, 172].map((cx) => <circle key={cx} cx={cx} cy="73" r="5" />)}
      </g>
      <g fill="#f4f3f1" fontSize="13" fontWeight="600" textAnchor="middle">
        <text x="102" y="57">A</text>
        <text x="158" y="57">B</text>
      </g>
      <m.g initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.7, duration: 0.6 }}>
        <path d="M188 52H238M229 45L238 52L229 59" stroke="#6ff0bd" strokeWidth="2.5" />
        <text x="214" y="38" fill="#6ff0bd" fontSize="13" fontWeight="600" textAnchor="middle">F</text>
      </m.g>
      <m.g initial={{ opacity: 0, x: 10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.7, duration: 0.6 }}>
        <path d="M72 52H22M31 45L22 52L31 59" stroke="#f2c94c" strokeWidth="2.5" />
        <text x="46" y="38" fill="#f2c94c" fontSize="13" fontWeight="600" textAnchor="middle">−F</text>
      </m.g>
    </svg>
  )
}

function LiveClass() {
  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl text-ink shadow-[0_18px_34px_-22px_rgb(21_22_26/0.7)] max-sm:rounded-xl max-sm:!bg-night max-sm:!bg-none max-sm:shadow-none" style={board}>
      <div className="flex items-center gap-3 px-4 pt-3">
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-mint px-2 py-1 text-[10px] font-semibold text-night max-sm:bg-transparent max-sm:p-0 max-sm:text-[12px] max-sm:text-mint">
          <i className="size-1.5 animate-pulse rounded-full bg-night max-sm:bg-mint" />Live now
        </span>
        <p className="truncate text-xs text-ink/70 max-sm:hidden">Physics XI-B with Mr. Arun Kumar</p>
        <span className="ml-auto shrink-0 text-[11px] text-ink/55">24 min</span>
      </div>

      <div className="flex min-h-0 flex-1 gap-3 px-4 py-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="font-display text-lg leading-tight">Newton's third law</p>
          <p className="text-[11px] text-ink/55 sm:hidden">Physics XI-B, Mr. Arun Kumar</p>
          <div className="min-h-0 flex-1"><Slide /></div>
        </div>
        <div className="flex w-36 shrink-0 flex-col justify-end gap-2 max-lg:hidden">
          <m.div
            className="rounded-xl rounded-br-sm bg-ink px-2.5 py-2 text-night"
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 1.4, duration: 0.5 }}
          >
            <p className="text-[10px] font-semibold text-night/55">Meera asked</p>
            <p className="text-[11px] leading-snug">Why don't the two forces cancel out?</p>
          </m.div>
          <div className="flex items-center gap-2 rounded-xl bg-ink/10 p-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-mint/20 text-[10px] font-semibold text-mint">AK</span>
            <span className="min-w-0 flex-1 truncate text-[11px]">Mr. Kumar</span>
            <MicVocal size={13} className="shrink-0 text-mint" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-ink/10 px-4 py-2.5">
        <div className="flex -space-x-1.5 max-sm:hidden">
          {['MR', 'SK', 'AN', 'JD'].map((initials, i) => (
            <span key={initials} className="grid size-6 place-items-center rounded-full text-[9px] font-semibold text-night ring-2 ring-bg" style={{ background: Object.values(subjects)[i] }}>{initials}</span>
          ))}
        </div>
        <p className="min-w-0 truncate text-[11px] text-ink/70">36 of 38 joined<span className="max-sm:hidden">, recording saves to lesson 7</span></p>
        <span className="ml-auto shrink-0 rounded-lg bg-ink px-3 py-1.5 text-[11px] font-semibold text-night">Join class</span>
      </div>
    </div>
  )
}

function Tasks() {
  return (
    <div className={`${panel} flex min-h-0 flex-col px-4 py-3 sm:max-lg:hidden max-sm:rounded-xl max-sm:border-night/10 max-sm:shadow-none`}>
      <p className="text-sm font-semibold">Waiting for you</p>
      <ul className="mt-1 flex min-h-0 flex-1 flex-col">
        {tasks.map(([title, detail, action]) => (
          <li key={title} className="flex flex-1 items-center gap-3 border-b border-night/6 last:border-0">
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-xs font-semibold max-sm:text-[12.5px] max-sm:font-medium max-sm:whitespace-normal">{title}</span>
              <span className="block truncate text-[11px] text-night/50">{detail}</span>
            </span>
            <span className="w-16 shrink-0 rounded-lg bg-night/5 py-1 text-center text-[11px] font-semibold max-sm:w-auto max-sm:bg-transparent max-sm:py-2 max-sm:text-right max-sm:text-xs max-sm:text-[#1f7a5a]">{action}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Timetable() {
  return (
    <div className={`${panel} px-4 py-3 max-sm:hidden`}>
      <div className="flex items-center gap-3">
        <p className="w-28 shrink-0 text-sm font-semibold">Today's classes</p>
        <div className="flex gap-3 text-[11px] text-night/55">
          {Object.entries(subjects).map(([name, colour]) => (
            <span key={name} className="flex items-center gap-1.5"><i className="size-2 rounded-[3px]" style={{ background: colour }} />{name}</span>
          ))}
        </div>
        <span className="ml-auto text-[11px] text-night/50">It is 11:10</span>
      </div>
      <div className="relative mt-2 space-y-1">
        {timetable.map(([section, lessons]) => (
          <div key={section} className="flex items-center">
            <span className="w-12 shrink-0 text-[11px] font-medium text-night/55">{section}</span>
            <div className="relative h-6 flex-1">
              {lessons.map(([subject, start, end]) => {
                const live = start <= NOW && NOW < end
                return (
                  <span
                    key={start}
                    className={`absolute inset-y-0 truncate rounded-md px-2 max-lg:px-1 text-[10px] leading-6 font-semibold ${end <= NOW ? 'text-night/45' : ''} ${live ? 'ring-1 ring-night' : ''}`}
                    style={{ left: at(start), width: `calc(${((end - start) / DAY_HOURS) * 100}% - 3px)`, background: live ? subjects[subject] : tint(subject, end <= NOW ? 16 : 34) }}
                  >
                    {subject}
                  </span>
                )
              })}
            </div>
          </div>
        ))}
        <div className="pointer-events-none absolute inset-y-0 right-0 left-12">
          <span className="absolute -inset-y-0.5 w-0.5 rounded bg-night" style={{ left: at(NOW) }} />
        </div>
      </div>
    </div>
  )
}

function Courses() {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-3 gap-3 max-md:hidden">
      {courses.map(([name, subject, chapter, done, total, note, behind], c) => (
        <div key={name} className={`${panel} flex flex-col justify-between overflow-hidden`}>
          <div className="px-3.5 py-2" style={{ background: tint(subject, 32) }}>
            <p className="flex items-baseline justify-between gap-2 text-xs font-semibold">
              <span className="truncate">{name}</span>
              <span className="shrink-0 text-[10px] font-medium text-night/60 max-lg:hidden">Lesson {done} of {total}</span>
            </p>
            <p className="truncate font-display text-[15px] leading-tight">{chapter}</p>
          </div>
          <div className="px-3.5 pt-2 pb-3">
            <div className="flex gap-0.5">
              {Array.from({ length: total }, (_, i) => (
                <m.span
                  key={i}
                  className="h-2 flex-1 rounded-sm"
                  style={{ background: i < done ? subjects[subject] : 'rgb(21 22 26 / 0.08)' }}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 + c * 0.1 + i * 0.04 }}
                />
              ))}
            </div>
            <p className={`mt-2 truncate text-[11px] ${behind ? 'font-semibold text-[color-mix(in_srgb,var(--color-danger)_45%,var(--color-night))]' : 'text-night/60'}`}>{note}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ProductDashboard() {
  return (
    <div className="flex h-full overflow-hidden rounded-t-[20px] bg-white text-left text-night">
      <aside className="flex w-48 shrink-0 flex-col p-3 text-ink max-md:hidden" style={deep}>
        <div className="px-2 py-2.5"><Logo /></div>
        {menu.map(([group, items]) => (
          <div key={group} className="mt-4">
            <p className="px-3 pb-1 text-[11px] text-ink/40">{group}</p>
            <ul className="space-y-0.5">
              {items.map(([label, Icon, count]) => (
                <li key={label} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] ${label === 'Dashboard' ? 'bg-mint/15 font-semibold text-mint' : 'text-ink/65'}`}>
                  <Icon size={15} strokeWidth={1.8} /> {label}
                  {count && <span className="ml-auto rounded-full bg-ink/10 px-1.5 text-[10px] text-ink/80">{count}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col bg-[#f6f7f6]">
        <div className="flex items-center gap-4 border-b border-night/7 bg-white px-4 py-2.5 sm:px-5">
          <div className="min-w-0">
            <p className="truncate font-display text-base">Good morning, Priya</p>
            <p className="truncate text-[11px] text-night/50">Tuesday on your campus. Sample data.</p>
          </div>
          <dl className="ml-auto flex gap-5 max-lg:hidden">
            {summary.map(([value, label]) => (
              <div key={label} className="flex items-baseline gap-1.5">
                <dd className="font-display text-lg">{value}</dd>
                <dt className="text-[11px] text-night/55">{label}</dt>
              </div>
            ))}
          </dl>
          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-night/10 max-xl:hidden"><Search size={15} /></span>
          <span className="relative grid size-9 shrink-0 place-items-center rounded-lg border border-night/10 max-lg:ml-auto max-sm:hidden">
            <Bell size={15} />
            <i className="absolute top-2 right-2 size-1.5 rounded-full bg-danger" />
          </span>
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-night text-xs font-semibold text-mint max-sm:ml-auto">PN</span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
          <div className="grid shrink-0 gap-3 max-sm:min-h-0 max-sm:flex-1 max-sm:grid-rows-[15rem_1fr] sm:h-60 lg:grid-cols-[1.6fr_1fr]">
            <LiveClass />
            <Tasks />
          </div>
          <Timetable />
          <Courses />
        </div>
      </div>
    </div>
  )
}
