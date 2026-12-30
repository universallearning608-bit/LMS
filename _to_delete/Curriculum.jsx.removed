/* The published curriculum of each class the student is enrolled in, with the class work under each unit.
   Reads the faculty portal's saved data in this browser; replace with an API call later. */
import { useState } from 'react'
import { isLive as liveAnnouncement, announcements, order } from '../../../announcements/model'
import { liveItems } from '../../../content/model'
import CurriculumView from '../../../curriculum/View'
import { latest } from '../../../curriculum/model'
import { classTitle } from '../../teacher/lib/classes'
import { attendance, niceDate, today } from '../../teacher/lib/grades'
import { useData } from '../../teacher/services/teacherApi'
import { Card, Heading, Tabs, ring } from '../components/ui'
import { student } from '../data'

const mine = (c) => c.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === student.register.toLowerCase())
const link = `text-sm font-medium text-night/70 underline underline-offset-4 hover:text-night ${ring}`
const empty = 'rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55'

export default function Curriculum() {
  const list = useData().classes.filter((c) => c.status === 'published' && mine(c))
  const [id, setId] = useState(() => new URLSearchParams(window.location.search).get('class') ?? '')
  const cls = list.find((c) => c.id === id) ?? list[0]
  if (!cls) return <p className={empty}>You are not enrolled in a class yet.</p>

  const choose = (next) => { setId(next); window.history.replaceState(null, '', `?class=${next}`) }
  const doc = latest(cls)
  const me = mine(cls)
  const notices = announcements(cls).filter(liveAnnouncement).sort(order).slice(0, 3)
  const percent = attendance(cls, me.id).percent

  const work = (unit) => {
    const linked = (items) => items.filter((x) => cls.unitLinks?.[x.id] === unit.id)
    const materials = cls.modules.filter((m) => m.unit === unit.title).flatMap(liveItems)
    const tasks = linked(cls.assignments.filter((a) => a.published))
    const quizzes = linked(cls.exams.filter((e) => e.published))
    const held = linked(cls.sessions.filter((s) => s.status !== 'cancelled' && s.date <= today() && s.marks[me.id]))
    const attended = held.filter((s) => s.marks[me.id] !== 'A').length
    if (!materials.length && !tasks.length && !quizzes.length && !held.length) return null
    return (
      <ul className="mt-3 space-y-1 rounded-2xl bg-night/4 px-3 py-2 text-sm">
        {materials.length > 0 && <li><a className={link} href={`/student/learn?class=${cls.id}`}>Course materials</a>: {materials.length} item{materials.length > 1 && 's'}</li>}
        {tasks.map((a) => <li key={a.id}><a className={link} href="/student/assignments">Assignment</a>: {a.title}, due {niceDate(a.due.slice(0, 10))}</li>)}
        {quizzes.map((e) => <li key={e.id}><a className={link} href="/student/exams">Quiz or exam</a>: {e.title}</li>)}
        {held.length > 0 && <li><a className={link} href="/student/attendance">Attendance</a>: {attended} of {held.length} classes on this unit</li>}
      </ul>
    )
  }

  return (
    <div className="space-y-3">
      {list.length > 1 && <Tabs label="Class" value={cls.id} onChange={choose} options={list.map((c) => [c.id, c.subject])} />}
      <section aria-label="Class" className="rounded-3xl bg-night px-5 py-4 text-ink">
        <p className="text-xs font-medium text-mint">{cls.code}, {cls.academicYear}, semester {cls.semester}</p>
        <h2 className="font-display text-xl font-semibold tracking-tight">{classTitle(cls)}</h2>
        <p className="text-xs text-ink/65">{doc ? `Version ${doc.version}, published ${niceDate(doc.publishedAt.slice(0, 10))}` : 'Curriculum not published yet'}{percent != null && `. Your attendance: ${percent}%`}</p>
      </section>
      {doc ? <CurriculumView key={cls.id} cls={cls} doc={doc} work={work} /> : <p className={empty}>Your teacher has not published the curriculum yet. It appears here as soon as they do.</p>}
      {notices.length > 0 && (
        <Card>
          <Heading href="/student/announcements" link="All notices">Class announcements</Heading>
          <ul className="divide-y divide-night/8">{notices.map((p) => <li key={p.id}><a href={`/student/announcements?item=${p.id}`} className={`block py-2 text-sm font-medium ${ring}`}>{p.title}</a></li>)}</ul>
        </Card>
      )}
    </div>
  )
}
