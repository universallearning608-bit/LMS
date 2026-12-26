import { AnimatePresence, m } from 'framer-motion'
import { BookOpen, CalendarCheck, ChartNoAxesColumn, ClipboardList, FolderOpen, MessagesSquare, Plus, Timer } from 'lucide-react'
import { useState } from 'react'
import SectionHeading from './SectionHeading'

const tones = ['bg-rotation-1', 'bg-rotation-2', 'bg-rotation-3', 'bg-rotation-4']

const modules = [
  { name: 'Course management', Icon: BookOpen, text: 'Courses broken into modules and lessons, with pricing where you need it and an approval step before publishing.', sample: [['Module 1: Motion', '4 lessons'], ['Module 2: Forces', '5 lessons'], ['Module 3: Energy', 'Draft']] },
  { name: 'Assignments', Icon: ClipboardList, text: 'Collect work, grade it with feedback and enforce attempt limits. Late submissions are flagged, not silently rejected.', sample: [['Lab report: friction', '31 submitted'], ['Problem set 4', '2 late'], ['Essay draft', 'Feedback sent']] },
  { name: 'Examinations', Icon: Timer, text: 'Quizzes are marked on the server the moment they are submitted, so results are immediate and consistent.', sample: [['Unit 3 quiz', 'Auto-marked'], ['Attempts allowed', '2'], ['Class average', '74%']] },
  { name: 'Attendance', Icon: CalendarCheck, text: 'Live class attendance comes from the video session itself, not from students marking themselves present.', sample: [['Present', '34 of 38'], ['Joined late', '2'], ['Absent', '2']] },
  { name: 'Analytics', Icon: ChartNoAxesColumn, text: 'Dashboards for each role: progress for students, class performance for teachers and growth trends for administrators.', sample: [['Active courses', '86'], ['Completion this term', '71%'], ['Pending approvals', '5']] },
  { name: 'Communication', Icon: MessagesSquare, text: 'Chat between students and teachers, class announcements and a notification centre with channel preferences.', sample: [['Announcement: XI-B', 'Lab moved to Fri'], ['Message from Meera', '1 unread'], ['Weekly parent report', 'Scheduled']] },
  { name: 'Learning resources', Icon: FolderOpen, text: 'Video, PDF and text materials attached to the lesson they belong to, with each student’s notes and history.', sample: [['Newton’s laws', 'Video, 12 min'], ['Formula sheet', 'PDF'], ['Worked examples', 'Reading']] },
]

function Preview({ index }) {
  const { name, Icon, text, sample } = modules[index]
  return (
    <div className={`rounded-[20px] p-6 text-night sm:p-8 ${tones[index % tones.length]}`}>
      <Icon size={34} strokeWidth={1.5} aria-hidden />
      <p className="mt-5 text-lg leading-relaxed font-medium">{text}</p>
      <ul className="mt-8 rounded-2xl bg-bg px-5 py-1 text-ink" aria-label={`${name} example`}>
        {sample.map(([left, right]) => (
          <li key={left} className="flex justify-between gap-4 border-t border-primary/10 py-4 text-sm first:border-0">
            <span className="font-semibold">{left}</span>
            <span className="text-right text-ink/60">{right}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Modules() {
  const [active, setActive] = useState(0)

  return (
    <section id="modules" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 lg:py-28">
      <SectionHeading title="Everything the term asks of you.">
        Seven modules that share the same students, courses and permissions.
      </SectionHeading>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <ul>
          {modules.map((mod, i) => (
            <li key={mod.name} className="border-b border-primary/15">
              <button
                type="button"
                onClick={() => setActive(i)}
                onMouseEnter={() => window.matchMedia('(min-width: 1024px) and (hover: hover)').matches && setActive(i)}
                aria-expanded={active === i}
                className="group flex w-full items-center justify-between gap-4 py-5 text-left focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className={`font-display text-2xl font-normal transition duration-200 ease-out sm:text-[2.1rem] ${active === i ? 'translate-x-2 text-primary' : 'text-ink/45 group-hover:text-ink'}`}>
                  {mod.name}
                </span>
                <Plus aria-hidden className={`shrink-0 text-primary transition-transform duration-200 ${active === i ? 'rotate-45' : ''}`} />
              </button>
              {active === i && (
                <m.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="pb-5 lg:hidden">
                  <Preview index={i} />
                </m.div>
              )}
            </li>
          ))}
        </ul>
        <div className="hidden lg:block">
          <div className="sticky top-24">
            <AnimatePresence mode="wait" initial={false}>
              <m.div key={active} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <Preview index={active} />
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
