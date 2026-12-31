/* The signed-in student's attendance, worked out from what faculty have submitted. */
import { isMarked, tally } from '../../teacher/components/attendance/model'
import { useData } from '../../teacher/services/teacherApi'
import { courses, student } from '../data'

const GOAL = 75
const ART = ['tree', 'database', 'chip', 'globe', 'solids'] // keys of CourseCover colours
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const dayOf = (date) => new Date(`${date}T12:00`).toLocaleDateString('en-GB', { weekday: 'short' })
const clock = (t) => `${((Number(t.slice(0, 2)) + 11) % 12) + 1}:${t.slice(3)} ${t < '12' ? 'AM' : 'PM'}`

export function useMyAttendance() {
  const { classes } = useData()
  const register = student.register.toLowerCase()
  const mine = classes.filter((c) => c.status === 'published').flatMap((c) => {
    const me = c.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === register)
    return me ? [{ c, sid: me.id }] : []
  })
  const subjects = mine.map(({ c, sid }, i) => {
    const known = courses.find((x) => x.name === c.subject)
    const marked = c.sessions.filter((s) => s.status !== 'cancelled' && isMarked(s) && s.marks[sid]).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
    const slots = {}
    for (const s of marked.slice(-12)) if (DAYS.includes(dayOf(s.date))) slots[dayOf(s.date)] = clock(s.start)
    return {
      id: c.id, name: c.subject, code: c.code, teacher: known?.teacher ?? 'Your faculty', art: known?.art ?? ART[i % ART.length],
      ...tally(marked, sid), lectures: tally(marked.filter((s) => s.type === 'Lecture'), sid), practicals: tally(marked.filter((s) => s.type === 'Practical'), sid),
      recent: marked.slice(-10).map((s) => s.marks[sid]), slots,
      history: marked.map((s) => ({ key: s.id, date: s.date, start: s.start, end: s.end, type: s.type, room: s.room, subject: c.subject, classId: c.id, mark: s.marks[sid], corrected: s.history?.some((h) => h.changes.some((x) => x.sid === sid)) })),
    }
  }).filter((s) => s.held)
  const held = subjects.reduce((n, s) => n + s.held, 0)
  const attended = subjects.reduce((n, s) => n + s.attended, 0)
  return { subjects, held, attended, goal: GOAL, overall: held ? Math.round((attended / held) * 100) : 0, low: subjects.filter((s) => s.attended / s.held < GOAL / 100) }
}
