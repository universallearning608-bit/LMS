/* What was taught in each of the student's classes and what is coming. Only published entries are read,
   and only through studentEntry, so the teacher's private remarks never reach this page. */
import { useState } from 'react'
import { byTime, diary, lessonFor, lessons, sessionOf, studentEntry, timed, topicStatus } from '../../../teaching/model'
import { classTitle } from '../../teacher/lib/classes'
import { niceDate, nowLocal, today } from '../../teacher/lib/grades'
import { shift, weekday } from '../../teacher/components/sessionForm'
import { useData } from '../../teacher/services/teacherApi'
import { Card, Heading, Tabs } from '../components/ui'
import { student } from '../data'

const enrolled = (c) => c.status === 'published' && c.students.some((s) => s.status === 'active' && s.register.trim().toLowerCase() === student.register.toLowerCase())
const empty = 'rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55'
const note = 'text-sm text-night/55'
const day = (d, start) => `${weekday(d)} ${niceDate(d)}${start ? `, ${start}` : ''}`

export default function Diary() {
  const list = useData().classes.filter(enrolled)
  const [id, setId] = useState(() => new URLSearchParams(window.location.search).get('class') ?? '')
  const [query, setQuery] = useState('')
  const cls = list.find((c) => c.id === id) ?? list[0]
  if (!cls) return <p className={empty}>You are not enrolled in a class yet.</p>

  const choose = (next) => { setId(next); setQuery(''); window.history.replaceState(null, '', `?class=${next}`) }
  const published = diary(cls).filter((e) => e.published)
  const entries = published.map((e) => studentEntry(cls, e)).sort((a, b) => byTime(b, a))
  const status = topicStatus(published)
  const pending = [...new Map(published.flatMap((e) => e.topics).filter((t) => status.get(t.id) !== 'done').map((t) => [t.id, { title: t.title, state: status.get(t.id) }])).values()]
  const upcoming = cls.sessions.filter((s) => s.status !== 'cancelled' && `${s.date}T${s.end}` >= nowLocal() && !published.some((e) => e.sessionId === s.id)).sort(byTime)
    .flatMap((s) => { const plan = lessonFor(cls, s.id); return plan?.shared ? [{ s, plan }] : [] }).slice(0, 5)
  const since = shift(today(), -14)
  const changes = [
    ...cls.sessions.filter((s) => s.date >= since && (s.status === 'cancelled' || s.movedFrom)).map((s) => ({ key: s.id, date: s.date, start: s.start, text: s.status === 'cancelled' ? `${s.type} on ${day(s.date, s.start)} is cancelled` : `${s.type} moved from ${day(s.movedFrom.date, s.movedFrom.start)} to ${day(s.date, s.start)}` })),
    ...lessons(cls).filter((l) => l.shared && l.movedFrom && sessionOf(cls, l)).map((l) => timed(cls, l)).filter((l) => l.date >= since).map((l) => ({ key: l.id, date: l.date, start: l.start, text: `${l.topics.map((t) => t.title).join(', ')}: moved from ${day(l.movedFrom.date, l.movedFrom.start)} to ${day(l.date, l.start)}` })),
  ].sort(byTime)
  const homework = entries.filter((e) => e.homework).slice(0, 5)
  const needle = query.trim().toLowerCase()
  const found = entries.filter((e) => `${niceDate(e.date)} ${[...e.covered, ...e.partial, ...e.missed, ...e.extra, e.summary, e.homework, e.activities].join(' ')}`.toLowerCase().includes(needle))

  return (
    <div className="space-y-3">
      {list.length > 1 && <Tabs label="Class" value={cls.id} onChange={choose} options={list.map((c) => [c.id, c.subject])} />}
      <section aria-label="Class" className="rounded-3xl bg-night px-5 py-4 text-ink">
        <p className="text-xs font-medium text-mint">{cls.code}, {cls.academicYear}, semester {cls.semester}</p>
        <h2 className="font-display text-xl font-semibold tracking-tight">{classTitle(cls)}</h2>
        <p className="text-xs text-ink/65">{entries.length ? `${entries.length} lessons recorded, last on ${niceDate(entries[0].date)}` : 'No lessons published yet'}</p>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <Heading>Coming up</Heading>
          {upcoming.length ? <ul className="divide-y divide-night/8 text-sm">{upcoming.map(({ s, plan }) => <li key={s.id} className="py-2"><p className="font-medium">{plan.topics.map((t) => t.title).join(', ')}</p><p className="text-night/55">{day(s.date, s.start)}, {s.type}</p></li>)}</ul> : <p className={note}>Upcoming topics have not been shared yet.</p>}
        </Card>
        <Card>
          <Heading>Rescheduled and cancelled</Heading>
          {changes.length ? <ul className="divide-y divide-night/8 text-sm">{changes.map((c) => <li key={c.key} className="py-2">{c.text}</li>)}</ul> : <p className={note}>No changes to your lessons.</p>}
        </Card>
        <Card>
          <Heading>Homework</Heading>
          {homework.length ? <ul className="divide-y divide-night/8 text-sm">{homework.map((e) => <li key={e.id} className="py-2"><p>{e.homework}</p><p className="text-night/55">Set on {niceDate(e.date)}</p></li>)}</ul> : <p className={note}>No homework set.</p>}
        </Card>
        <Card>
          <Heading>Missed or unfinished topics</Heading>
          {pending.length ? <ul className="divide-y divide-night/8 text-sm">{pending.map((t) => <li key={t.title} className="flex items-center justify-between gap-3 py-2"><span>{t.title}</span><span className="shrink-0 rounded-full bg-warning/25 px-2.5 py-1 text-xs font-medium">{t.state === 'partial' ? 'Partly covered' : 'Not covered yet'}</span></li>)}</ul> : <p className={note}>The class is up to date.</p>}
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">Lesson by lesson</h2>
        <input type="search" aria-label="Search lessons" placeholder="Search lessons" value={query} onChange={(e) => setQuery(e.target.value)} className="h-11 w-full max-w-60 rounded-2xl border border-night/12 bg-white px-4 text-sm" />
      </div>
      {!found.length ? <p className={empty}>{entries.length ? 'No lesson matches your search.' : 'Your teacher has not published a diary entry yet.'}</p> : found.map((e) => (
        <Card key={e.id}>
          <p className="text-sm font-semibold">{day(e.date, e.start)} <span className="font-normal text-night/55">{e.type}</span></p>
          {e.summary && <p className="mt-1 text-sm">{e.summary}</p>}
          <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {[['Covered', e.covered], ['Partly covered', e.partial], ['Missed', e.missed], ['Also taught', e.extra], ['Activities', [e.activities]], ['Homework', [e.homework]]].filter(([, x]) => x.filter(Boolean).length).map(([k, x]) => <div key={k}><dt className="text-xs text-night/50">{k}</dt><dd>{x.join(', ')}</dd></div>)}
          </dl>
        </Card>
      ))}
    </div>
  )
}
