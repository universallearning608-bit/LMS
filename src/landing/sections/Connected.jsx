import { m } from 'framer-motion'
import { Award, BookOpen, CalendarCheck, CalendarDays, ChartNoAxesColumn, ClipboardList, FileCheck2, FolderOpen, MessagesSquare, Send, Sparkles, Timer, Video } from 'lucide-react'

/* [name, icon, horizontal and vertical centre on wide screens, in percent] */
const modules = [
  ['Courses', BookOpen, 29.5, 6.5],
  ['Live classes', Video, 19, 28.25],
  ['Attendance', CalendarCheck, 8.5, 50],
  ['Quizzes', Timer, 28, 50],
  ['Assignments', ClipboardList, 19.5, 71.75],
  ['Resources', FolderOpen, 29.5, 93.5],
  ['Results', FileCheck2, 70.5, 6.5],
  ['Analytics', ChartNoAxesColumn, 81, 28.25],
  ['Timetable', CalendarDays, 72, 50],
  ['Certificates', Award, 91.5, 50],
  ['Messages', MessagesSquare, 80.5, 71.75],
  ['Parent reports', Send, 70.5, 93.5],
]

/* [left %, top %, size px, opacity] */
const stars = [
  [15, 4, 6, 0.3], [27, 6, 5, 0.3], [31, 8, 4, 0.2], [57, 6, 5, 0.25], [66, 10, 5, 0.3], [78, 12, 6, 0.3], [69, 13, 3, 0.2],
  [20, 14, 3, 0.2], [34, 11, 3, 0.2], [73, 5, 3, 0.2], [5, 49, 2, 0.3], [16, 47, 3, 0.25], [23, 55, 2, 0.3], [34, 62, 2, 0.2],
  [86, 46, 3, 0.25], [91, 55, 2, 0.3], [96, 66, 3, 0.2], [10, 85, 3, 0.25], [18, 93, 2, 0.3], [38, 87, 3, 0.2], [46, 94, 2, 0.3],
  [55, 80, 2, 0.2], [62, 90, 3, 0.2], [72, 86, 2, 0.3], [83, 93, 3, 0.2], [93, 84, 2, 0.25], [41, 56, 2, 0.2], [60, 58, 2, 0.2],
]

/* Silver blue and near black, mixed from the theme tokens */
const palette = {
  '--silver': 'color-mix(in srgb, color-mix(in srgb, var(--color-rotation-3) 74%, var(--color-rotation-4)) 40%, var(--color-ink))',
  '--deep': 'color-mix(in srgb, color-mix(in srgb, var(--color-rotation-3) 74%, var(--color-rotation-4)) 3%, color-mix(in srgb, var(--color-bg) 40%, black))',
}

const mix = (colour, amount) => `color-mix(in srgb, ${colour} ${amount}%, transparent)`

function Sky() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* wide haze, side rays, then the bright core of the light */}
      <div className="absolute top-0 left-1/2 h-[38rem] w-[max(100%,70rem)] -translate-x-1/2" style={{ background: `radial-gradient(46% 100% at 50% 0%, ${mix('var(--silver)', 24)}, ${mix('var(--silver)', 7)} 55%, transparent 100%)` }} />
      <div
        className="absolute top-0 left-1/2 h-[30rem] w-[60rem] -translate-x-1/2 blur-2xl [mask-image:linear-gradient(180deg,black,transparent)]"
        style={{ background: `conic-gradient(from 90deg at 50% -12%, transparent 30deg, ${mix('var(--silver)', 14)} 48deg, transparent 66deg, ${mix('var(--silver)', 22)} 90deg, transparent 114deg, ${mix('var(--silver)', 14)} 132deg, transparent 150deg)` }}
      />
      <div className="absolute -top-16 left-1/2 h-64 w-80 -translate-x-1/2 blur-2xl" style={{ background: `radial-gradient(50% 75% at 50% 20%, ${mix('var(--silver)', 70)}, transparent 100%)` }} />
      {stars.map(([left, top, size, opacity]) => (
        <span key={`${left}-${top}`} className="absolute rounded-full bg-(--silver)" style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, opacity }} />
      ))}
    </div>
  )
}

const star = (cx, cy, r) =>
  `M${cx} ${cy - r}Q${cx + r * 0.16} ${cy - r * 0.16} ${cx + r} ${cy}Q${cx + r * 0.16} ${cy + r * 0.16} ${cx} ${cy + r}Q${cx - r * 0.16} ${cy + r * 0.16} ${cx - r} ${cy}Q${cx - r * 0.16} ${cy - r * 0.16} ${cx} ${cy - r}Z`

function Hub() {
  return (
    <div
      aria-hidden
      className="grid size-52 place-items-center rounded-full border border-transparent lg:size-60"
      style={{
        background: `radial-gradient(circle, color-mix(in srgb, var(--silver) 14%, var(--deep)) 30%, var(--deep) 66%) padding-box, linear-gradient(180deg, ${mix('var(--silver)', 14)}, ${mix('var(--silver)', 8)} 55%, ${mix('var(--silver)', 85)}) border-box`,
        boxShadow: `0 0 60px -8px ${mix('var(--silver)', 26)}, inset 0 -14px 26px -18px ${mix('var(--silver)', 70)}`,
      }}
    >
      <div
        className="grid size-28 place-items-center rounded-full text-night lg:size-32"
        style={{
          background: 'linear-gradient(180deg, color-mix(in srgb, var(--silver) 25%, white), var(--silver))',
          boxShadow: `0 0 36px 2px ${mix('var(--silver)', 28)}`,
        }}
      >
        <svg viewBox="0 0 48 48" className="size-14 lg:size-16" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
          <path d={star(30, 17, 13)} />
          <path d={star(15, 32, 9)} />
        </svg>
      </div>
    </div>
  )
}

/* A dark glass capsule whose rim catches the light at the top left and bottom */
const glass = {
  background: `linear-gradient(180deg, color-mix(in srgb, var(--color-ink) 6%, var(--deep)), var(--deep)) padding-box, linear-gradient(165deg, ${mix('var(--color-ink)', 70)}, ${mix('var(--color-ink)', 10)} 34%, ${mix('var(--color-ink)', 6)} 68%, ${mix('var(--color-ink)', 38)}) border-box`,
}

export default function Connected() {
  return (
    <section id="connected" className="relative scroll-mt-20 overflow-hidden px-5 py-24 text-center sm:py-32" style={{ ...palette, background: 'linear-gradient(180deg, var(--deep) 80%, var(--color-night))' }}>
      <Sky />

      <div className="relative">
        <p
          className="inline-flex items-center gap-3 rounded-full border border-transparent py-1 pr-5 pl-1 text-sm"
          style={{ background: `linear-gradient(var(--deep), var(--deep)) padding-box, linear-gradient(180deg, ${mix('var(--silver)', 20)}, ${mix('var(--silver)', 85)}) border-box`, boxShadow: `0 4px 18px -6px ${mix('var(--silver)', 45)}` }}
        >
          <span className="grid size-7 place-items-center rounded-full" style={{ background: `radial-gradient(circle at 30% 25%, ${mix('var(--silver)', 75)}, ${mix('var(--silver)', 12)} 70%)` }}>
            <Sparkles size={14} fill="currentColor" aria-hidden />
          </span>
          Integration
        </p>
        <h2 className="mt-6 text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[1.1] font-medium tracking-[-0.035em]">Effortless Connectivity</h2>
        <p className="mx-auto mt-6 max-w-2xl text-[15px] leading-7 text-ink/55 text-balance sm:text-base">
          Bring courses, live classes, assessment and reporting together, so teachers enter information once and everyone who needs it can see it.
        </p>
      </div>

      <div className="relative mx-auto mt-16 max-w-[68rem] lg:mt-24 lg:h-[24rem]">
        <div className="mx-auto mb-12 w-fit lg:absolute lg:top-1/2 lg:left-1/2 lg:mb-0 lg:-translate-1/2">
          <Hub />
        </div>
        <ul className="flex flex-wrap justify-center gap-3 lg:block">
          {modules.map(([name, Icon, left, top], i) => (
            <li key={name} className="lg:absolute lg:-translate-1/2" style={{ left: `${left}%`, top: `${top}%` }}>
              <m.span
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ delay: (i % 6) * 0.07, duration: 0.5 }}
                className="flex h-12 items-center gap-3 rounded-full border border-transparent pr-5 pl-4 text-[15px] whitespace-nowrap shadow-[0_10px_24px_-14px_black] lg:text-base"
                style={glass}
              >
                <Icon size={21} strokeWidth={2} className="text-ink/50" aria-hidden />
                {name}
              </m.span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
