/* Every class the student is enrolled in, as the teachers set them up. There is no server yet, so this reads
   the faculty portal's saved data in this browser; replace useData with a student API call later. */
import { classTitle } from '../../teacher/lib/classes'
import { attendance, niceWhen, nowLocal } from '../../teacher/lib/grades'
import { useData } from '../../teacher/services/teacherApi'
import { faculty } from '../../teacher/services/tenant'
import { student } from '../data'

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
  const mine = useData().classes.flatMap((cls) => {
    const me = cls.status === 'published' && cls.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === register)
    return me ? [{ cls, percent: attendance(cls, me.id).percent }] : []
  })

  return (
    <section aria-label="My classes" className="rounded-3xl border border-night/8 bg-white p-5 lg:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-base font-bold tracking-tight">My classes</h2>
        <p className="text-xs text-night/55">Enrolled in {mine.length}</p>
      </div>
      {mine.length ? (
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {mine.map(({ cls, percent }) => (
            <li key={cls.id} className="rounded-2xl bg-night/4 px-4 py-3 text-sm">
              <p className="font-semibold">{classTitle(cls)}</p>
              <p className="text-night/55">{cls.code}, {faculty.name}, semester {cls.semester}</p>
              <p className="mt-1.5">{when(cls)}</p>
              <p className="text-night/55">{percent == null ? 'No attendance yet' : `${percent}% attendance`}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-night/55">You are not enrolled in a class yet. It appears here once your teacher adds you and publishes it.</p>}
    </section>
  )
}
