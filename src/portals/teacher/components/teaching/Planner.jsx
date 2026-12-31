/* The week of one class: its timetable sessions, with the lesson plan for each. */
import { CalendarOff, ChevronLeft, ChevronRight, Circle, CircleCheck, CircleDot, CircleX, Copy, Plus, Target } from 'lucide-react'
import { useState } from 'react'
import { Card, Heading, Tabs, ring } from '../../../../components/portal/ui'
import { latest } from '../../../../curriculum/model'
import { byTime, diary, entryFor, lessonFor, lessons, mondayOf, sessionOf, timed, topicStatus, unitsOf } from '../../../../teaching/model'
import { niceDate, today } from '../../lib/grades'
import { toast } from '../../services/notify'
import { uid, updateClass, useData } from '../../services/teacherApi'
import { Chip, Empty, field, link, note } from '../kit'
import SessionForm, { days, shift, weekday } from '../sessionForm'
import PlanForm, { when } from './PlanForm'
import { DateTile, action, panel, solid } from './parts'

const arrow = `grid size-10 place-items-center rounded-lg border border-night/12 hover:border-night/35 ${ring}`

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
    const tag = 'rounded-md px-2 py-0.5 text-[11px] font-semibold'
    return (
      <li key={s.id} className={`flex flex-col rounded-xl border p-3.5 text-sm ${off ? 'border-night/8 bg-night/4 text-night/45' : plan ? 'border-night/10' : 'border-dashed border-night/25'}`}>
        <div className="flex items-start justify-between gap-2">
          <p className={`font-bold tabular-nums ${off ? 'line-through' : ''}`}>{s.start} – {s.end}</p>
          <p className="flex flex-wrap justify-end gap-1">
            {off && <span className={`${tag} bg-danger/25`}>Cancelled</span>}
            {(s.movedFrom || plan?.movedFrom) && <span className={`${tag} bg-warning/30`}>Rescheduled</span>}
            {entry && <span className={`${tag} bg-mint/40`}>Diary done</span>}
          </p>
        </div>
        <p className="text-xs text-night/50">{s.type} · {s.room || s.delivery}</p>
        <p className={`mt-2 ${plan ? 'font-semibold' : 'text-night/45'}`}>{plan ? plan.topics.map((t) => t.title).join(', ') : 'Not planned yet'}</p>
        {view === 'day' && plan && (
          <dl className="mt-3 grid gap-x-6 gap-y-3 border-t border-night/8 pt-3 sm:grid-cols-2">
            {[['Objectives', plan.objectives], ['Teaching methods', plan.methods.join(', ')], ['Expected outcomes', plan.outcomes], ['Reference materials', plan.references]].filter(([, x]) => x).map(([k, x]) => <div key={k}><dt className="text-xs text-night/50">{k}</dt><dd className="whitespace-pre-line">{x}</dd></div>)}
          </dl>
        )}
        {!off && !archived && (
          <p className="mt-auto flex flex-wrap gap-1.5 pt-3">
            {published && <button type="button" className={plan ? action : solid} aria-label={`${plan ? 'Edit plan' : 'Plan lesson'}, ${when(s)}`} onClick={() => setPlanning(s.id)}>{plan ? 'Edit plan' : 'Plan lesson'}</button>}
            {s.date <= today() && <button type="button" className={entry ? action : solid} onClick={() => open('diary', s.id)}>{entry ? 'Diary' : 'Write diary'}</button>}
            {view === 'day' && <button type="button" className={action} onClick={() => setEditing(s)}>Reschedule</button>}
          </p>
        )}
      </li>
    )
  }

  const planningSession = cls.sessions.find((s) => s.id === planning && s.status !== 'cancelled')
  return (
    <div className="space-y-3">
      {!published && <p role="status" className="rounded-2xl bg-warning/20 px-4 py-3 text-sm">This class has no published curriculum yet, so lessons cannot be planned from it. <a className={link} href={`/teacher/class?id=${cls.id}&tab=curriculum`}>Publish the curriculum</a></p>}
      <section className={`${panel} overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 p-3">
          <div className="flex gap-1">
            <button type="button" aria-label="Earlier" onClick={() => setDate(shift(date, view === 'day' ? -1 : -7))} className={arrow}><ChevronLeft size={17} aria-hidden /></button>
            <button type="button" aria-label="Later" onClick={() => setDate(shift(date, view === 'day' ? 1 : 7))} className={arrow}><ChevronRight size={17} aria-hidden /></button>
          </div>
          <div className="mr-auto">
            <h2 className="font-display text-lg leading-tight font-bold tracking-tight">{view === 'day' ? `${weekday(date)} ${niceDate(date)}` : `${niceDate(monday)} to ${niceDate(shift(monday, 5))}`}</h2>
            <p className="flex items-center gap-2 text-xs text-night/55">
              <span aria-hidden className="h-1.5 w-20 overflow-hidden rounded-full bg-night/8"><span className="block h-full rounded-full bg-mint-deep" style={{ width: `${week.length ? (planned / week.length) * 100 : 0}%` }} /></span>
              {planned} of {week.length} sessions planned this week
              <button type="button" className={link} onClick={() => setDate(today())}>Today</button>
            </p>
          </div>
          <Tabs label="Planner view" value={view} onChange={setView} options={[['week', 'Week'], ['day', 'Day']]} />
          <button type="button" className={`${action} !h-11 !text-sm`} disabled={archived || !week.length} onClick={copyLastWeek}><Copy size={15} aria-hidden /> Copy last week</button>
          <button type="button" className={`${solid} !h-11 !text-sm`} disabled={archived} onClick={() => setEditing({})}><Plus size={16} aria-hidden /> Extra session</button>
        </div>
        <label className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-night/8 bg-night/[0.025] px-4 py-3 text-sm font-semibold">
          <Target size={16} aria-hidden /> Plan for the week
          <input key={monday} defaultValue={cls.weekGoals?.[monday] ?? ''} disabled={archived} placeholder="What should this week achieve?" onBlur={(e) => { const text = e.target.value.trim(); if (text !== (cls.weekGoals?.[monday] ?? '')) updateClass(cls.id, (c) => { c.weekGoals = { ...c.weekGoals, [monday]: text } }, 'Saved the plan for the week') }} className={`${field} !mt-0 !h-10 min-w-48 flex-1 !rounded-lg font-normal`} />
        </label>
      </section>

      <div className={`${panel} divide-y divide-night/8`}>
        {dates.map((d) => {
          const holiday = data.holidays.find((h) => h.date === d)
          const list = on(d)
          return (
            <section key={d} aria-label={`${weekday(d)} ${niceDate(d)}`} className="flex gap-4 p-3 sm:p-4">
              <DateTile date={d} dark={d === today()} />
              <div className="min-w-0 flex-1 self-center">
                {holiday && <p className={`flex items-center gap-2 text-sm font-semibold ${list.length ? 'mb-2' : ''}`}><CalendarOff size={15} aria-hidden /> {holiday.title}</p>}
                {list.length ? <ul className={`grid gap-2 ${view === 'week' ? 'sm:grid-cols-2 2xl:grid-cols-3' : ''}`}>{list.map(card)}</ul> : !holiday && <p className="text-sm text-night/40">No session</p>}
              </div>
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
        <section className="pt-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold">{cls.subject} curriculum, version {published.version}</h3>
            <a className={action} href={`/teacher/class?id=${cls.id}&tab=curriculum`}>Open curriculum</a>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {unitsOf(cls).map((u) => {
              const covered = u.topics.filter((t) => status.get(t.id) === 'done').length
              return (
                <div key={u.id} className={`${panel} p-4`}>
                  <h4 className="text-sm font-bold">{u.title}</h4>
                  <p className="mt-2 flex items-center gap-2 text-xs text-night/55 tabular-nums">
                    <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-night/8"><span className="block h-full rounded-full bg-mint-deep" style={{ width: `${u.topics.length ? (covered / u.topics.length) * 100 : 0}%` }} /></span>
                    {covered} of {u.topics.length} covered
                  </p>
                  <ul className="mt-2 text-sm">{u.topics.map((t) => {
                    const state = status.get(t.id)
                    const Mark = state === 'done' ? CircleCheck : state === 'partial' ? CircleDot : state === 'missed' ? CircleX : Circle
                    return (
                      <li key={t.id} className="flex items-center gap-2.5 py-1.5">
                        <Mark size={16} aria-hidden className={`shrink-0 ${state === 'done' ? 'text-mint-deep' : state === 'partial' ? 'text-rotation-2' : state === 'missed' ? 'text-danger' : 'text-night/25'}`} />
                        <span className="min-w-0 flex-1">{t.title}</span>
                        {state === 'partial' && <span className="text-[11px] font-semibold text-night/55">Partly</span>}
                        {state === 'missed' && <span className="text-[11px] font-semibold text-night/55">Missed</span>}
                        {state === 'done' && <span className="sr-only">Covered</span>}
                      </li>
                    )
                  })}</ul>
                </div>
              )
            })}
          </div>
        </section>
      ) : <Empty>The subject curriculum appears here once it is published.</Empty>}

      {planningSession && published && <PlanForm cls={cls} classes={classes} session={planningSession} onClose={close} />}
      {editing && <SessionForm classes={[cls]} session={editing.id ? { ...editing, cls } : undefined} initial={{ classId: cls.id, date }} onClose={() => setEditing(null)} onSaved={(s) => setDate(s.date)} />}
    </div>
  )
}
