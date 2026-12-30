/* A term of made-up sessions so that history and monthly reports have something to show. */
import { faculty } from '../../services/tenant'

const iso = (d) => d.toLocaleDateString('en-CA')
const hour = (h) => `${String(h).padStart(2, '0')}:00`

export function addAttendance(data) {
  const classes = data.classes.filter((c) => c.status === 'published' && c.facultyId === faculty.id)
  const taken = data.classes.flatMap((c) => c.sessions)
  const free = (date, start, end) => !taken.some((s) => s.date === date && s.start < end && start < s.end)
  classes.forEach((c, k) => {
    const room = c.sessions.find((s) => s.room)?.room || `Room ${301 + k}`
    const students = c.students.filter((s) => s.status === 'active')
    let n = 0
    const add = (date, type, start, marked) => {
      const end = hour(Number(start.slice(0, 2)) + 1)
      if (!free(date, start, end)) return
      n++
      const marks = !marked ? {} : Object.fromEntries(students.map((s, i) => {
        const h = (i * 7 + n * 13 + k * 3) % 19
        /* a few students miss often enough to show a shortage */
        const often = (i === 2 && n % 3 === 0) || (i === 0 && k === 1 && n % 4 === 0)
        return [s.id, often || h < 2 ? 'A' : h === 2 ? 'L' : 'P']
      }))
      const session = { id: `${c.id}-att${n}`, date, start, end, room: type === 'Practical' ? 'Lab 2' : room, type, delivery: 'In-person', notes: '', title: '', link: '', recording: '', status: 'scheduled', substitute: '', marks, ...(marked && { taken: { at: `${date}T${end}`, by: faculty.name } }) }
      c.sessions.push(session)
      taken.push(session)
    }
    for (let back = 75; back >= 1; back--) {
      const d = new Date()
      d.setDate(d.getDate() - back)
      const weekday = d.getDay()
      if (weekday === 1 + (k % 5) || weekday === 1 + ((k + 2) % 5)) add(iso(d), 'Lecture', hour(9 + k), true)
      if (weekday === 1 + ((k + 3) % 5)) add(iso(d), 'Practical', hour(14 + k), true)
    }
    add(iso(new Date()), 'Lecture', hour(9 + k), false)
    if (k === 0) add(iso(new Date()), 'Practical', hour(14), false)
    for (const s of c.sessions) if (Object.keys(s.marks).length) s.taken ??= { at: `${s.date}T${s.end}`, by: faculty.name }
  })
}
