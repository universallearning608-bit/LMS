/* The week of one class: its timetable sessions, with the lesson plan for each. */
import { ChevronLeft, ChevronRight, Copy, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Heading, Tabs, ring } from '../../../../components/portal/ui'
import { latest } from '../../../../curriculum/model'
import { byTime, diary, entryFor, lessonFor, lessons, mondayOf, sessionOf, timed, topicStatus, unitsOf } from '../../../../teaching/model'
import { niceDate, today } from '../../lib/grades'
import { toast } from '../../services/notify'
import { uid, updateClass, useData } from '../../services/teacherApi'
import { Chip, Empty, field, link, note } from '../kit'
import SessionForm, { days, shift, weekday } from '../sessionForm'
import PlanForm, { when } from './PlanForm'
import { StateChip } from './parts'

const arrow = `grid size-10 place-items-center rounded-full border border-night/10 bg-white ${ring}`
const short = (d) => new Date(`${d}T12:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export default function Planner({ cls, classes, open, session, done }) {
  const data = useData()
  const named = cls.sessions.find((s) => s.id === session)
  const [view, setView] = useState('week')
  const [date, setDate] = useState(named?.date ?? today())
  const [planning, setPlanning] = useState(named?.id ?? '')
  const [editing, setEditing] = useState(null) // session being rescheduled, or {} for an extra one
  const published = latest(cls)
  const archived = cls.status === 'archived'
  const monday = mondayOf(date)
  const dates = view === 'day' ? [date] : days.map((_, i) => shift(monday, i))
  const on = (d) => cls.sessions.filter((s) => s.date === d).sort(byTime)
  const week = days.flatMap((_, i) => on(shift(monday, i))).filter((s) => s.status !== 'cancelled')
  const planned = week.filter((s) => lessonFor(cls, s.id)).length
  const status = topicStatus(diary(cls))
  /* plans whose session was cancelled or removed need a new home */
  const stranded = lessons(cls).map((l) => timed(cls, l)).filter((l) => (l.gone || l.cancelled) && l.date >= shift(today(), -14))

  const copyLastWeek = () => {
    let copied = 0
    updateClass(cls.id, (c) => {
      for (const s of week) {
        if (lessonFor(c, s.id)) continue
        const before = shift(s.date, -7)
        const source = lessons(c).find((l) => { const x = sessionOf(c, l); return x && x.date === before && x.start === s.start })
        if (!source) continue
        c.lessons.push({ ...structuredClone(source), id: uid(), sessionId: s.id, date: s.date, start: s.start, end: s.end, type: s.type, movedFrom: undefined })
        copied++
      }
    })
    toast(copied ? `Copied ${copied} plan${copied > 1 ? 's' : ''} from last week` : 'No matching plans last week for the unplanned sessions', copied ? 'good' : 'bad')
  }
  const close = () => { setPlanning(''); done() }
  const rehome = (l) => {
    const next = cls.sessions.filter((s) => s.status !== 'cancelled' && s.date >= today() && !lessonFor(cls, s.id) && !entryFor(cls, s.id)).sort(byTime)[0]
    if (!next) return toast('There is no free session to move it to.', 'bad')
    updateClass(cls.id, (c) => { Object.assign(c.lessons.find((x) => x.id === l.id), { movedFrom: l.movedFrom ?? { date: l.date, start: l.start }, sessionId: next.id, date: next.date, start: next.start, end: next.end, type: next.type }) }, `Moved the lesson plan to ${niceDate(next.date)}`)
  }

  const card = (s) => {
    const plan = lessonFor(cls, s.id)
    const entry = entryFor(cls, s.id)
    const off = s.status === 'cancelled'
    return (
      <li key={s.id} className={`rounded-2xl border p-3 text-sm ${off ? 'border-night/8 bg-night/4 text-night/45' : plan ? 'border-night/10 bg-white' : 'border-dashed border-night/20 bg-white/60'}`}>
        <p className={`font-semibold tabular-nums ${off ? 'line-through' : ''}`}>{s.start} to {s.end}</p>
        <p className="text-xs text-night/50">{s.type}{s.room ? `, ${s.room}` : `, ${s.delivery}`}</p>
        {plan && <p className={`mt-1.5 ${view === 'week' ? 'line-clamp-3' : ''} font-medium`}>{plan.topics.map((t) => t.title).join(', ')}</p>}
        {view === 'day' && plan && (
          <dl className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {[['Objectives', plan.objectives], ['Teaching methods', plan.methods.join(', ')], ['Expected outcomes', plan.outcomes], ['Reference materials', plan.references]].filter(([, x]) => x).map(([k, x]) => <div key={k}><dt className="text-xs text-night/50">{k}</dt><dd className="whitespace-pre-line">{x}</dd></div>)}
          </dl>
        )}
        <p className="mt-1.5 flex flex-wrap gap-1">
          {off && <Chip tone="bad">Cancelled</Chip>}
          {(s.movedFrom || plan?.movedFrom) && <Chip tone="warn">Rescheduled</Chip>}
          {entry && <Chip tone="good">Diary done</Chip>}
        </p>
        {!off && !archived && (
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
            {published && <button type="button" className={link} aria-label={`${plan ? 'Edit plan' : 'Plan lesson'}, ${when(s)}`} onClick={() => setPlanning(s.id)}>{plan ? 'Edit plan' : 'Plan lesson'}</button>}
            {s.date <= today() && <button type="button" className={link} onClick={() => open('diary', s.id)}>{entry ? 'Diary' : 'Write diary'}</button>}
            {view === 'day' && <button type="button" className={link} onClick={() => setEditing(s)}>Reschedule</button>}
          </p>
        )}
      </li>
    )
  }

  const planningSession = cls.sessions.find((s) => s.id === planning && s.status !== 'cancelled')
  return (
    <div className="space-y-3">
      {!published && <p role="status" className="rounded-2xl bg-warning/20 px-4 py-3 text-sm">This class has no published curriculum yet, so lessons cannot be planned from it. <a className={link} href={`/teacher/class?id=${cls.id}&tab=curriculum`}>Publish the curriculum</a></p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs label="Planner view" value={view} onChange={setView} options={[['week', 'Week'], ['day', 'Day']]} />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="light" disabled={archived || !week.length} onClick={copyLastWeek}><Copy size={15} aria-hidden /> Copy last week</Button>
          <Button disabled={archived} onClick={() => setEditing({})}><Plus size={16} aria-hidden /> Extra session</Button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Earlier" onClick={() => setDate(shift(date, view === 'day' ? -1 : -7))} className={arrow}><ChevronLeft size={17} aria-hidden /></button>
        <div className="text-center">
          <p className="text-sm font-semibold">{view === 'day' ? `${weekday(date)} ${niceDate(date)}` : `${niceDate(monday)} to ${niceDate(shift(monday, 5))}`} <button type="button" className={`ml-3 ${link}`} onClick={() => setDate(today())}>Today</button></p>
          <p className={note}>{planned} of {week.length} sessions planned this week</p>
        </div>
        <button type="button" aria-label="Later" onClick={() => setDate(shift(date, view === 'day' ? 1 : 7))} className={arrow}><ChevronRight size={17} aria-hidden /></button>
      </div>
      <label className="block text-sm font-medium">Plan for the week
        <input key={monday} defaultValue={cls.weekGoals?.[monday] ?? ''} disabled={archived} placeholder="What should this week achieve?" onBlur={(e) => { const text = e.target.value.trim(); if (text !== (cls.weekGoals?.[monday] ?? '')) updateClass(cls.id, (c) => { c.weekGoals = { ...c.weekGoals, [monday]: text } }, 'Saved the plan for the week') }} className={`${field} font-normal`} />
      </label>

      <div className={view === 'week' ? 'grid gap-2 sm:grid-cols-3 lg:grid-cols-6' : ''}>
        {dates.map((d) => {
          const holiday = data.holidays.find((h) => h.date === d)
          return (
            <section key={d} aria-label={`${weekday(d)} ${niceDate(d)}`} className={`min-w-0 rounded-3xl border p-2 ${d === today() ? 'border-night bg-white' : 'border-night/8 bg-white/60'}`}>
              <h3 className="px-1 pb-2 font-display text-sm font-semibold">{weekday(d)} <span className="font-normal text-night/50">{short(d)}</span></h3>
              {holiday && <p className="mb-2"><Chip tone="warn">{holiday.title}</Chip></p>}
              {on(d).length ? <ul className="space-y-2">{on(d).map(card)}</ul> : <p className="px-1 py-3 text-xs text-night/45">No session</p>}
            </section>
          )
        })}
      </div>

      {stranded.length > 0 && (
        <Card>
          <Heading>Plans that need a new session</Heading>
          <ul className="divide-y divide-night/8 text-sm">
            {stranded.map((l) => <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span>{niceDate(l.date)}: {l.topics.map((t) => t.title).join(', ')} <Chip tone="bad">{l.gone ? 'Session removed' : 'Session cancelled'}</Chip></span><button type="button" className={link} onClick={() => rehome(l)}>Move to next free session</button></li>)}
          </ul>
        </Card>
      )}

      {published ? (
        <Card>
          <Heading href={`/teacher/class?id=${cls.id}&tab=curriculum`} link="Open curriculum">{cls.subject} curriculum, version {published.version}</Heading>
          <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {unitsOf(cls).map((u) => (
              <div key={u.id}>
                <h3 className="text-sm font-semibold">{u.title}</h3>
                <ul className="mt-1 text-sm">{u.topics.map((t) => <li key={t.id} className="flex items-start justify-between gap-2 py-1"><span className="min-w-0">{t.title}</span><StateChip state={status.get(t.id)} /></li>)}</ul>
              </div>
            ))}
          </div>
        </Card>
      ) : <Empty>The subject curriculum appears here once it is published.</Empty>}

      {planningSession && published && <PlanForm cls={cls} classes={classes} session={planningSession} onClose={close} />}
      {editing && <SessionForm classes={[cls]} session={editing.id ? { ...editing, cls } : undefined} initial={{ classId: cls.id, date }} onClose={() => setEditing(null)} onSaved={(s) => setDate(s.date)} />}
    </div>
  )
}
