import { AnimatePresence, m } from 'framer-motion'
import { BarChart3, BookOpen, CalendarDays, Home, MessageSquare, Video } from 'lucide-react'

/* One quiz, seen by three roles. All figures are sample data. */
const views = {
  Student: {
    greeting: 'Good morning, Meera',
    block: { tone: 'bg-rotation-1', title: 'Physics XI: Laws of motion', meta: 'Lesson 7 of 11', progress: 0.64 },
    stats: [['3', 'classes today'], ['1', 'quiz due'], ['92%', 'attendance']],
    rows: [['Unit 3 quiz', 'Due 6:00 PM', 'Start'], ['Live doubt session', '4:00 PM with R. Iyer', 'Join'], ['Lab report', 'Graded yesterday', '18/20']],
  },
  Teacher: {
    greeting: 'Good morning, Mr. Iyer',
    block: { tone: 'bg-rotation-2', title: 'Unit 3 quiz: Physics XI-B', meta: '31 of 38 submitted', progress: 0.82 },
    stats: [['7', 'yet to submit'], ['12', 'to grade'], ['74%', 'class average']],
    rows: [['Lab reports', '12 waiting for marks', 'Grade'], ['Live doubt session', '4:00 PM, 38 invited', 'Start'], ['Lesson 8 notes', 'Draft', 'Edit']],
  },
  Admin: {
    greeting: 'Main campus, this week',
    block: { tone: 'bg-rotation-3', title: 'Unit 3 assessments across Grade XI', meta: '5 of 6 sections complete', progress: 0.83 },
    stats: [['1,240', 'students'], ['68', 'teachers'], ['91%', 'attendance']],
    rows: [['Course: Statistics XII', 'Waiting for approval', 'Review'], ['Teacher verification', '2 pending', 'Open'], ['Parent weekly report', 'Sends Friday', 'Preview']],
  },
}

const rail = [Home, BookOpen, CalendarDays, Video, MessageSquare, BarChart3]

export default function DashboardPreview({ role }) {
  const view = views[role]

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="rounded-[28px] bg-night/6 p-2 sm:p-3">
        <div className="flex overflow-hidden rounded-[20px] bg-bg text-left text-ink shadow-[0_30px_60px_-30px_rgb(21_22_26/0.45)]">
          <div aria-hidden className="flex w-14 shrink-0 flex-col items-center gap-5 border-r border-primary/10 py-5 text-ink/40 max-sm:hidden">
            {rail.map((Icon, i) => <Icon key={i} size={18} className={i === 0 ? 'text-primary' : ''} />)}
          </div>

          <div className="h-[470px] min-w-0 flex-1 p-4 sm:h-[410px] sm:p-6">
            <AnimatePresence mode="wait" initial={false}>
              <m.div key={role} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-display text-lg font-normal sm:text-xl">{view.greeting}</p>
                  <span className="shrink-0 text-xs text-ink/65">Sample data</span>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-[1.1fr_1fr]">
                  <div className={`flex flex-col justify-between rounded-2xl p-4 text-night sm:h-40 ${view.block.tone}`}>
                    <p className="max-w-[18ch] font-display text-xl leading-tight font-normal">{view.block.title}</p>
                    <div className="mt-3">
                      <p className="text-xs font-medium">{view.block.meta}</p>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-night/15">
                        <m.div className="h-full origin-left bg-night" initial={{ scaleX: 0 }} animate={{ scaleX: view.block.progress }} transition={{ duration: 0.6 }} />
                      </div>
                    </div>
                  </div>
                  <dl className="grid grid-cols-3 content-center gap-2">
                    {view.stats.map(([value, label]) => (
                      <div key={label} className="flex flex-col-reverse justify-end">
                        <dt className="text-xs text-ink/60">{label}</dt>
                        <dd className="font-display text-2xl font-normal sm:text-3xl">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <ul className="mt-3">
                  {view.rows.map(([title, detail, action]) => (
                    <li key={title} className="flex items-center justify-between gap-3 border-t border-primary/10 py-2.5 first:border-0">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{title}</span>
                        <span className="block truncate text-xs text-ink/65">{detail}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-primary/8 px-3 py-1 text-xs font-semibold text-primary">{action}</span>
                    </li>
                  ))}
                </ul>
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}
