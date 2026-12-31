/* Every class the student is enrolled in, as the teachers set them up. There is no server yet, so this reads
   the faculty portal's saved data in this browser; replace useData with a student API call later. */
import { Plus } from 'lucide-react'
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

function Meter({ name, value, bar }) {
  return (
    <span className="min-w-0">
      <span className="flex justify-between gap-1 text-[11px] text-night/50">{name}<span className="font-semibold text-night tabular-nums">{value == null ? '-' : `${value}%`}</span></span>
      <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-night/8"><span className={`block h-full rounded-full ${bar}`} style={{ width: `${value ?? 0}%` }} /></span>
    </span>
  )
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

  /* columns the last row leaves free on a wide screen; an invitation to join fills them */
  const free = (3 - (mine.length % 3)) % 3

  return (
    <section aria-label="My classes" className="rounded-3xl border border-night/6 bg-white p-5 shadow-[0_1px_2px_rgb(21_22_26/0.04),0_12px_32px_-16px_rgb(21_22_26/0.12)] sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold tracking-tight">My classes <span className="ml-1 text-sm font-medium text-night/45">{mine.length}</span><span className="block text-xs font-normal text-night/45">Attendance and course progress</span></h2>
        <button type="button" onClick={() => setJoining(true)} className={`h-9 rounded-lg border border-night/12 px-3 text-sm font-semibold hover:border-night/35 ${ring}`}>Join a class</button>
      </div>
      {mine.length ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {mine.map(({ cls, percent }, i) => (
            <li key={cls.id} className="min-w-0">
              <a href={`/student/courses?class=${cls.id}`} title={classTitle(cls)} className={`group flex h-full flex-col rounded-2xl border border-night/8 p-4 transition-[translate,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-night/15 hover:shadow-xl hover:shadow-night/10 motion-reduce:transform-none ${ring}`}>
                <span className="flex items-center gap-3">
                  <CourseCover name={ART[i % ART.length]} className="size-14" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold text-night/45">{cls.code}</span>
                    <span className="block truncate font-display text-sm font-bold">{cls.subject}</span>
                    <span className="block truncate text-xs text-night/55">{when(cls)}</span>
                  </span>
                </span>
                <span className="mt-4 grid grid-cols-2 gap-4">
                  <Meter name="Attendance" value={percent} bar={percent != null && percent < 75 ? 'bg-rotation-2' : 'bg-mint-deep'} />
                  <Meter name="Course" value={progress[cls.id] ?? 0} bar="bg-night" />
                </span>
              </a>
            </li>
          ))}
          {free > 0 && (
            <li className={`${mine.length % 2 ? '' : 'sm:col-span-2'} ${free === 2 ? 'lg:col-span-2' : 'lg:col-span-1'}`}>
              <button type="button" onClick={() => setJoining(true)} className={`flex h-full min-h-28 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-night/15 text-sm font-semibold text-night/55 hover:border-night/40 hover:text-night ${ring}`}><Plus size={16} aria-hidden /> Join another class</button>
            </li>
          )}
        </ul>
      ) : <p className="mt-3 text-sm text-night/55">You are not enrolled in a class yet. It appears here once your teacher adds you and publishes it.</p>}
      {waiting.map((c) => <p key={c.id} className="mt-2 text-sm text-night/55">Waiting for approval: {classTitle(c)}</p>)}
      {joining && <JoinClass onClose={() => setJoining(false)} />}
    </section>
  )
}
