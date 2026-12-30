/* Attendance is one record per student per scheduled session: session.marks[studentId]. */
import { presentMarks } from '../../lib/grades'
import { csv, download, xlsx } from '../../lib/office'
import { faculty } from '../../services/tenant'

export const STATUS = [['P', 'Present'], ['A', 'Absent'], ['L', 'Late']]
export const statusName = (code) => ({ P: 'Present', A: 'Absent', L: 'Late', OD: 'On duty' })[code] ?? 'Not marked'
export const statusTone = (code) => ({ P: 'good', A: 'bad', L: 'warn', OD: 'good' })[code] ?? 'plain'
export const teacherName = faculty.name
export const isMarked = (s) => Object.keys(s.marks).length > 0
export const monthName = (key) => new Date(`${key}-01T00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
export const byTime = (a, b) => (a.date + a.start).localeCompare(b.date + b.start)

/* attended, held and percentage for one student over the sessions given; late counts as attended */
export function tally(sessions, sid) {
  const mine = sessions.filter((s) => s.status !== 'cancelled' && s.marks[sid])
  const attended = mine.filter((s) => presentMarks.includes(s.marks[sid])).length
  return { attended, held: mine.length, percent: mine.length ? Math.round((attended / mine.length) * 100) : null }
}

/* one row per student per marked session */
export const records = (classes) => classes.flatMap((c) => c.sessions.filter((s) => s.status !== 'cancelled' && isMarked(s)).flatMap((s) => c.students.filter((x) => s.marks[x.id]).map((student) => ({ c, s, student, mark: s.marks[student.id] }))))
  .sort((a, b) => byTime(b.s, a.s) || a.student.name.localeCompare(b.student.name))

export const exportRows = (name, rows, type) => download(`${name}.${type}`, type === 'xlsx' ? xlsx(rows) : csv(rows))

/* Save a first submission or a correction. Returns false if it would have created a second record. */
export function submit(cls, sessionId, marks, correcting) {
  const s = cls.sessions.find((x) => x.id === sessionId)
  if (!s || (isMarked(s) && !correcting)) return false
  const at = new Date().toISOString()
  if (correcting) {
    const changes = Object.keys(marks).filter((sid) => marks[sid] !== s.marks[sid]).map((sid) => ({ sid, from: s.marks[sid] ?? '', to: marks[sid] }))
    s.history = [...(s.history ?? []), { at, by: teacherName, changes }]
  } else s.taken = { at, by: teacherName }
  Object.assign(s.marks, marks)
  return true
}
