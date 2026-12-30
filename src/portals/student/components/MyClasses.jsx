/* Every class the student is enrolled in, as the teachers set them up. There is no server yet, so this reads
   the faculty portal's saved data in this browser; replace useData with a student API call later. */
import { useState } from 'react'
import { latest } from '../../../curriculum/model'
import { classTitle } from '../../teacher/lib/classes'
import { attendance, niceWhen, nowLocal } from '../../teacher/lib/grades'
import { useData } from '../../teacher/services/teacherApi'
import { faculty } from '../../teacher/services/tenant'
import { student } from '../data'
import JoinClass from './JoinClass'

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

  return (
    <section aria-label="My classes" className="rounded-3xl border border-night/8 bg-white p-5 lg:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-base font-bold tracking-tight">My classes</h2>
        <p className="text-xs text-night/55">Enrolled in {mine.length} <button type="button" onClick={() => setJoining(true)} className="ml-2 font-medium text-night underline underline-offset-4">Join a class</button></p>
      </div>
      {mine.length ? (
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {mine.map(({ cls, percent }) => (
            <li key={cls.id} className="rounded-2xl bg-night/4 px-4 py-3 text-sm">
              <p className="font-semibold">{classTitle(cls)}</p>
              <p className="text-night/55">{cls.code}, {faculty.name}, semester {cls.semester}</p>
              <p className="mt-1.5">{when(cls)}</p>
              <p className="text-night/55">{percent == null ? 'No attendance yet' : `${percent}% attendance`}</p>
              <a href={`/student/curriculum?class=${cls.id}`} className="mt-1.5 inline-block font-medium underline underline-offset-4">{latest(cls) ? 'Curriculum & Syllabus' : 'Curriculum not published yet'}</a>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-night/55">You are not enrolled in a class yet. It appears here once your teacher adds you and publishes it.</p>}
      {waiting.map((c) => <p key={c.id} className="mt-2 text-sm text-night/55">Waiting for approval: {classTitle(c)}</p>)}
      {joining && <JoinClass onClose={() => setJoining(false)} />}
    </section>
  )
}
