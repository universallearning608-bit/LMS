/* The class diary of each of the student's classes: one dated page per lesson, with a planner beside it
   (calendar, what is coming, homework, topics to catch up). Only published entries are read, and only
   through studentEntry, so the teacher's private remarks never reach this page. */
import { BookOpenText, CalendarClock, ChevronLeft, ChevronRight, NotebookPen, Search } from 'lucide-react'
import { useState } from 'react'
import { byTime, diary, lessonFor, lessons, sessionOf, studentEntry, timed, topicStatus } from '../../../teaching/model'
import { classTitle } from '../../teacher/lib/classes'
import { niceDate, nowLocal, today } from '../../teacher/lib/grades'
import { shift, weekday } from '../../teacher/components/sessionForm'
import { useData } from '../../teacher/services/teacherApi'
import { ring, tones } from '../components/ui'
import { Tabs } from '../../../components/portal/ui'
import { student } from '../data'

const enrolled = (c) => c.status === 'published' && c.students.some((s) => s.status === 'active' && s.register.trim().toLowerCase() === student.register.toLowerCase())
const empty = 'rounded-2xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55'
const note = 'text-sm text-night/55'
const panel = 'rounded-2xl border border-night/8 bg-white p-5'
const title = 'mb-3 font-display text-base font-semibold tracking-tight'
const part = (d, options) => new Date(`${d}T12:00`).toLocaleDateString('en-GB', options)
const monthName = (m) => part(`${m}-01`, { month: 'long', year: 'numeric' })
const nextMonth = (m, by) => { const [y, n] = m.split('-').map(Number); return new Date(y, n - 1 + by, 1).toLocaleDateString('en-CA').slice(0, 7) }
const day = (d, start) => `${weekday(d)} ${niceDate(d)}${start ? `, ${start}` : ''}`

export default function Diary() {
  const list = useData().classes.filter(enrolled)
  const [id, setId] = useState(() => new URLSearchParams(window.location.search).get('class') ?? '')
  const [query, setQuery] = useState('')
  const [show, setShow] = useState('all')
  const [side, setSide] = useState('diary') // phones show one of the two at a time
  const [month, setMonth] = useState(() => today().slice(0, 7))
  const cls = list.find((c) => c.id === id) ?? list[0]
  if (!cls) return <p className={empty}>You are not enrolled in a class yet.</p>

  const choose = (next) => { setId(next); setQuery(''); setShow('all'); setMonth(today().slice(0, 7)); window.history.replaceState(null, '', `?class=${next}`) }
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
  const unfinished = (e) => e.partial.length + e.missed.length > 0
  const found = entries.filter((e) => (show === 'all' || (show === 'homework' ? e.homework : unfinished(e))) && `${niceDate(e.date)} ${[...e.covered, ...e.partial, ...e.missed, ...e.extra, e.summary, e.homework, e.activities].join(' ')}`.toLowerCase().includes(needle))

  const months = [...new Set(found.map((e) => e.date.slice(0, 7)))]
  const taught = new Set(entries.map((e) => e.date))
  const ahead = new Set(cls.sessions.filter((x) => x.status !== 'cancelled' && x.date >= today() && !taught.has(x.date)).map((x) => x.date))
  const moved = new Set(changes.map((x) => x.date))
  const blanks = (new Date(`${month}-01T12:00`).getDay() + 6) % 7
  const days = Array.from({ length: new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
  /* from the calendar to that day's page */
  const turnTo = (d) => {
    setQuery('')
    setShow('all')
    setSide('diary')
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`day-${d}`)?.scrollIntoView({ behavior: 'smooth' })))
  }
  const Topics = ({ name, list: items, dot }) => items.length > 0 && (
    <div className="flex flex-wrap items-baseline gap-2"><span className="w-24 shrink-0 text-xs text-night/50">{name}</span><span className="flex min-w-0 flex-1 flex-wrap gap-1.5">{items.map((x) => <span key={x} className="flex items-center gap-1.5 rounded-md border border-night/10 px-2.5 py-0.5 text-sm font-medium"><span aria-hidden className={`size-1.5 shrink-0 rounded-full ${dot}`} />{x}</span>)}</span></div>
  )

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header>
        <h2 className="font-display text-3xl font-bold tracking-tight">Class diary</h2>
        <p className="mt-1 text-sm text-night/55">What was taught in each lesson, what is coming and what to catch up.</p>
      </header>

      {list.length > 1 && (
        <div role="group" aria-label="Class" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((c) => (
            <button key={c.id} type="button" aria-pressed={c.id === cls.id} onClick={() => choose(c.id)} className={`group flex items-center gap-3 rounded-xl border border-night/8 bg-white p-2.5 text-left transition-[border-color,box-shadow] duration-200 ease-out hover:border-night/25 hover:shadow-md hover:shadow-night/5 aria-pressed:border-night aria-pressed:shadow-md aria-pressed:shadow-night/8 ${ring}`}>
              <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-lg text-xs font-bold group-aria-pressed:bg-night group-aria-pressed:text-ink ${tones[c.tone]}`}>{c.subject.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).slice(0, 3).join('')}</span>
              <span className="min-w-0"><span className="line-clamp-2 text-[13px] leading-snug font-semibold">{c.subject}</span><span className="block text-[11px] text-night/45">{c.code}</span></span>
            </button>
          ))}
        </div>
      )}

      <section aria-label="Class" className="overflow-hidden rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-night text-mint"><BookOpenText size={18} /></span>
            <div className="min-w-0">
              <h3 className="font-display text-lg leading-snug font-bold tracking-tight">{classTitle(cls)}</h3>
              <p className="text-xs text-night/55">{entries.length ? `Last lesson recorded on ${niceDate(entries[0].date)}` : 'No lessons published yet'}</p>
            </div>
          </div>
          <p className={`rounded-md px-2.5 py-1 text-xs font-semibold ${tones[cls.tone]}`}>{cls.code} · Semester {cls.semester} · {cls.academicYear}</p>
        </div>
        <dl className="grid grid-cols-3 divide-x divide-night/8 border-t border-night/8 bg-night/2">
          {[['Lessons', entries.length], ['Homework', entries.filter((e) => e.homework).length], ['To catch up', pending.length]].map(([k, v]) => <div key={k} className="flex flex-col-reverse px-5 py-3 sm:px-6"><dt className="text-xs text-night/50">{k}</dt><dd className="font-display text-2xl leading-tight font-bold tabular-nums">{v}</dd></div>)}
        </dl>
      </section>

      <div role="group" aria-label="View" className="grid grid-cols-2 gap-1 rounded-2xl bg-night/6 p-1 lg:hidden">
        {[['diary', 'Diary pages'], ['planner', 'Planner']].map(([k, name]) => <button key={k} type="button" aria-pressed={side === k} onClick={() => setSide(k)} className={`h-10 rounded-xl text-sm font-semibold text-night/55 aria-pressed:bg-white aria-pressed:text-night ${ring}`}>{name}</button>)}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <aside aria-label="Planner" className={`space-y-3 lg:order-2 lg:block ${side === 'planner' ? '' : 'hidden'}`}>
          <section aria-label="Calendar" className={panel}>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">{monthName(month)}</h3>
              <span className="flex">
                {[[-1, ChevronLeft, 'Previous month'], [1, ChevronRight, 'Next month']].map(([by, Icon, name]) => <button key={name} type="button" aria-label={name} onClick={() => setMonth(nextMonth(month, by))} className={`grid size-8 place-items-center rounded-full hover:bg-night/6 ${ring}`}><Icon size={16} aria-hidden /></button>)}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} aria-hidden className="pb-1 font-semibold text-night/35">{d}</span>)}
              {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
              {days.map((d) => {
                const Cell = taught.has(d) ? 'button' : 'span'
                const state = taught.has(d) ? 'bg-mint/40 font-semibold transition-colors duration-200 hover:bg-mint' : ahead.has(d) ? 'border border-night/40 font-semibold' : 'text-night/45'
                return (
                  <Cell key={d} {...(taught.has(d) ? { type: 'button', onClick: () => turnTo(d), 'aria-label': `Open ${niceDate(d)}` } : {})} className={`relative grid aspect-square place-items-center rounded-lg ${state} ${d === today() ? 'ring-2 ring-mint-deep' : ''} ${taught.has(d) ? ring : ''}`}>
                    {Number(d.slice(8))}
                    {moved.has(d) && <span aria-hidden className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-rotation-2" />}
                  </Cell>
                )
              })}
            </div>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-night/55">
              {[['bg-mint/60', 'Recorded'], ['border border-night/40', 'Coming'], ['rounded-full bg-rotation-2', 'Changed']].map(([c, name]) => <span key={name} className="flex items-center gap-1.5"><span aria-hidden className={`size-2.5 rounded-sm ${c}`} />{name}</span>)}
            </p>
          </section>

          <section aria-label="Coming up" className={panel}>
            <h3 className={title}>Coming up</h3>
            {upcoming.length ? (
              <ul className="space-y-2">
                {upcoming.map(({ s, plan }) => (
                  <li key={s.id} className="flex gap-3">
                    <span aria-hidden className={`grid w-12 shrink-0 content-center justify-items-center rounded-xl py-1.5 leading-tight ${tones[cls.tone]}`}><span className="font-display text-lg font-bold">{Number(s.date.slice(8))}</span><span className="text-[10px]">{part(s.date, { month: 'short' })}</span></span>
                    <span className="min-w-0 text-sm"><span className="block font-semibold">{plan.topics.map((t) => t.title).join(', ')}</span><span className="block text-xs text-night/55">{day(s.date, s.start)}, {s.type}</span></span>
                  </li>
                ))}
              </ul>
            ) : <p className={note}>Upcoming topics have not been shared yet.</p>}
          </section>

          <section aria-label="Rescheduled and cancelled" className={`rounded-3xl p-5 ${changes.length ? 'bg-rotation-2/15' : 'border border-night/8 bg-white'}`}>
            <h3 className={`flex items-center gap-2 ${title}`}><CalendarClock size={17} aria-hidden /> Rescheduled and cancelled</h3>
            {changes.length ? <ul className="space-y-2 text-sm">{changes.map((c) => <li key={c.key}>{c.text}</li>)}</ul> : <p className={note}>No changes to your lessons.</p>}
          </section>

          <section aria-label="Homework" className={panel}>
            <h3 className={title}>Homework</h3>
            {homework.length ? <ul className="space-y-2">{homework.map((e) => <li key={e.id} className="rounded-xl bg-night/5 px-4 py-3 text-sm"><p className="font-medium">{e.homework}</p><p className="text-xs text-night/55">Set on {niceDate(e.date)}</p></li>)}</ul> : <p className={note}>No homework set.</p>}
          </section>

          <section aria-label="Missed or unfinished topics" className={panel}>
            <h3 className={title}>Missed or unfinished topics</h3>
            {pending.length ? <ul className="divide-y divide-night/8 text-sm">{pending.map((t) => <li key={t.title} className="flex items-center justify-between gap-3 py-2"><span className="font-medium">{t.title}</span><span className="shrink-0 rounded-full bg-warning/25 px-2.5 py-1 text-xs font-medium">{t.state === 'partial' ? 'Partly covered' : 'Not covered yet'}</span></li>)}</ul> : <p className={note}>The class is up to date.</p>}
          </section>
        </aside>

        <section aria-label="Lesson by lesson" className={`min-w-0 space-y-4 lg:block ${side === 'diary' ? '' : 'hidden'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-auto flex items-center gap-2 font-display text-lg font-semibold"><BookOpenText size={19} aria-hidden /> Lesson by lesson</h2>
            <label className="flex h-10 items-center gap-2 rounded-xl border border-night/10 bg-white px-3 focus-within:border-night max-sm:w-full sm:w-60">
              <Search size={15} aria-hidden className="text-night/45" />
              <input type="search" aria-label="Search lessons" placeholder="Search lessons" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
            </label>
          </div>
          <div className="flex">
            <Tabs label="Show" value={show} onChange={setShow} options={[['all', 'All lessons'], ['homework', 'With homework'], ['catchup', 'Not finished']]} />
          </div>

          {!found.length && <p className={empty}>{entries.length ? 'No lesson matches your search.' : 'Your teacher has not published a diary entry yet.'}</p>}
          {months.map((m) => (
            <div key={m} className="space-y-3">
              <h3 className="flex items-center gap-3 text-xs font-bold text-night/45">{monthName(m)}<span aria-hidden className="h-px flex-1 bg-night/12" /></h3>
              {found.filter((e) => e.date.startsWith(m)).map((e, i, inMonth) => (
                <article key={e.id} id={inMonth[i - 1]?.date === e.date ? undefined : `day-${e.date}`} aria-label={day(e.date, e.start)} className="flex scroll-mt-24 overflow-hidden rounded-2xl border border-night/8 bg-white transition-[border-color,box-shadow] duration-300 ease-out hover:border-night/20 hover:shadow-lg hover:shadow-night/8">
                  <div className="flex w-16 shrink-0 flex-col items-center border-r border-night/8 pt-4 leading-none sm:w-20">
                    <span className="text-xs font-semibold text-night/55">{weekday(e.date).slice(0, 3)}</span>
                    <span className="mt-1 font-display text-3xl font-bold tabular-nums">{Number(e.date.slice(8))}</span>
                    <span className="mt-1 text-xs text-night/55">{part(e.date, { month: 'short' })}</span>
                  </div>
                  <div className="min-w-0 flex-1 p-4 sm:px-5">
                    <p className="flex flex-wrap items-center gap-2 text-xs text-night/55"><span className="rounded-md bg-night/5 px-2 py-1 font-semibold text-night">{e.type}</span>{e.start}</p>
                    {e.summary && <p className="mt-2.5 text-sm leading-6">{e.summary}</p>}
                    <div className="mt-3 space-y-2 border-t border-night/8 pt-3 empty:hidden">
                      <Topics name="Covered" list={e.covered} dot="bg-mint-deep" />
                      <Topics name="Partly covered" list={e.partial} dot="bg-rotation-1" />
                      <Topics name="Missed" list={e.missed} dot="bg-rotation-2" />
                      <Topics name="Also taught" list={e.extra} dot="bg-night/35" />
                      {e.activities && <p className="flex flex-wrap gap-2 text-sm"><span className="w-24 shrink-0 text-xs text-night/50">Activities</span><span className="min-w-0 flex-1">{e.activities}</span></p>}
                    </div>
                    {e.homework && <p className="mt-3 flex gap-2.5 rounded-xl bg-night/5 px-3.5 py-2.5 text-sm"><NotebookPen size={16} aria-hidden className="mt-0.5 shrink-0" /><span><span className="block text-xs font-semibold text-night/55">Homework</span>{e.homework}</span></p>}
                  </div>
                </article>
              ))}
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
