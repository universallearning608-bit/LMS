/* Every class the student is enrolled in, as the teachers set them up. There is no server yet, so this reads
   the faculty portal's saved data in this browser; replace useData with a student API call later. */
import { useState } from 'react'
import { classTitle } from '../../teacher/lib/classes'
import { attendance, niceWhen, nowLocal } from '../../teacher/lib/grades'
import { useData } from '../../teacher/services/teacherApi'
import { useMyClasses } from '../services/learning'
import CourseCover from './CourseCover'
import { student } from '../data'
import JoinClass from './JoinClass'
import { ring } from './ui'

const ART = ['tree', 'database', 'chip', 'globe', 'solids', 'browser', 'speech'] // keys of CourseCover colours

/* "Mon, Wed 09:00" from the class's fixed week; otherwise the next session on its timetable */
function when(cls) {
  if (cls.weekly?.length) {
    const byTime = Map.groupBy(cls.weekly, (s) => s.start)
    return [...byTime].map(([start, slots]) => `${slots.map((s) => s.day).join(', ')} ${start}`).join('; ')
  }
  const next = cls.sessions.filter((s) => s.status !== 'cancelled' && `${s.date}T${s.start}` >= nowLocal()).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0]
  return next ? `Next: ${niceWhen(`${next.date}T${next.start}`)}` : 'Timetable not set yet'
}

export default function MyClasses() {
  const register = student.register.toLowerCase()
  const [joining, setJoining] = useState(false)
  const { classes } = useData()
  const waiting = classes.filter((c) => c.status === 'published' && c.requests?.some((r) => r.status === 'pending' && r.register.toLowerCase() === register))
  const mine = classes.flatMap((cls) => {
    const me = cls.status === 'published' && cls.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === register)
    return me ? [{ cls, percent: attendance(cls, me.id).percent }] : []
  })

  const progress = Object.fromEntries(useMyClasses().map((c) => [c.cls.id, c.progress.percent]))

  return (
    <section aria-label="My classes" className="rounded-2xl border border-night/8 bg-white p-5 shadow-sm shadow-night/5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold tracking-tight">My classes <span className="ml-1 text-sm font-medium text-night/45">{mine.length}</span><span className="block text-xs font-normal text-night/45">The ring shows your attendance</span></h2>
        <button type="button" onClick={() => setJoining(true)} className={`h-9 rounded-lg border border-night/12 px-3 text-sm font-semibold hover:border-night/35 ${ring}`}>Join a class</button>
      </div>
      {mine.length ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {mine.map(({ cls, percent }, i) => (
            <li key={cls.id}>
              <a href={`/student/courses?class=${cls.id}`} title={classTitle(cls)} className={`group flex h-full flex-col overflow-hidden rounded-xl border border-night/10 bg-white transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:shadow-night/10 motion-reduce:transform-none ${ring}`}>
                <span className="relative block h-20 overflow-hidden">
                  <CourseCover name={ART[i % ART.length]} className="h-full w-full !justify-items-end !rounded-none pr-2 transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none [&>svg]:!w-24 [&>svg]:opacity-45" />
                  <span className="absolute inset-0 flex flex-col justify-end bg-gradient-to-r from-night/45 to-transparent px-3 py-2 text-white">
                    <span className="text-[10px] font-semibold opacity-80">{cls.code}</span>
                    <span className="line-clamp-2 font-display text-sm leading-4 font-bold">{cls.subject}</span>
                  </span>
                </span>
                <span className="block px-3 pt-2 text-[11px] leading-4 font-semibold">{when(cls)}</span>
                <span className="mt-auto flex items-center gap-3 px-3 pt-2 pb-3">
                  <span className="relative grid size-11 shrink-0 place-items-center">
                    <svg viewBox="0 0 36 36" aria-hidden className="absolute inset-0 -rotate-90">
                      <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" className="stroke-night/8" />
                      <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${percent ?? 0} 100`} className={percent != null && percent < 75 ? 'stroke-rotation-2' : 'stroke-mint-deep'} />
                    </svg>
                    <span className="text-[10px] leading-none font-bold tabular-nums">{percent == null ? '-' : `${percent}%`}<span className="sr-only"> attendance</span></span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-1 text-[11px] text-night/50">Course<span className="font-semibold text-night tabular-nums">{progress[cls.id] ?? 0}%</span></span>
                    <span aria-hidden className="mt-1 block h-1 overflow-hidden rounded-full bg-night/8"><span className="block h-full rounded-full bg-night" style={{ width: `${progress[cls.id] ?? 0}%` }} /></span>
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-night/55">You are not enrolled in a class yet. It appears here once your teacher adds you and publishes it.</p>}
      {waiting.map((c) => <p key={c.id} className="mt-2 text-sm text-night/55">Waiting for approval: {classTitle(c)}</p>)}
      {joining && <JoinClass onClose={() => setJoining(false)} />}
    </section>
  )
}
