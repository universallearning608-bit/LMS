import { AlertTriangle, CalendarDays, CalendarOff, ChevronLeft, ChevronRight, Pencil, Plus, RotateCcw, Trash2, Video, X } from 'lucide-react'
import { useState } from 'react'
import { Button, Tabs, ring } from '../../../components/portal/ui'
import CourseCover from '../../student/components/CourseCover'
import { Empty, FormDrawer, Pick, link, note } from '../components/kit'
import WeeklyTimetable, { syncWeekly } from '../components/weeklyTimetable'
import SessionForm, { days, sessionName, shift, weekday } from '../components/sessionForm'
import { classOption, group } from '../lib/classes'
import { conflicts, niceDate, today } from '../lib/grades'
import { confirm } from '../services/notify'
import { uid, update, updateClass, useData } from '../services/teacherApi'

const ART = ['tree', 'database', 'chip', 'globe', 'solids', 'browser', 'speech'] // keys of CourseCover colours
const panelBox = 'rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5'
const action = `flex h-9 items-center gap-1.5 rounded-lg border border-night/12 bg-white px-3 text-xs font-semibold hover:border-night/35 ${ring}`
const icon = `grid size-9 place-items-center rounded-lg text-night/50 hover:bg-night/6 hover:text-night ${ring}`

/* The teaching sessions of all classes, or of one when a class is given (its Timetable tab). */
export default function Timetable({ cls }) {
  const data = useData()
  const classes = data.classes.filter((c) => c.status !== 'archived')
  const [view, setView] = useState('week')
  const [date, setDate] = useState(today())
  const [picked, setPicked] = useState(() => cls?.id ?? new URLSearchParams(window.location.search).get('class') ?? '')
  const [panel, setPanel] = useState(null)
  const shown = data.classes.filter((c) => (picked ? c.id === picked : c.status !== 'archived'))
  const clash = conflicts(classes)
  const holidays = [...data.holidays].sort((a, b) => a.date.localeCompare(b.date))
  const monday = shift(date, -((new Date(`${date}T12:00`).getDay() + 6) % 7))
  const dates = view === 'day' ? [date] : [...days.map((_, i) => shift(monday, i))]
  const sessions = shown.flatMap((c) => c.sessions.map((s) => ({ ...s, cls: c }))).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const inRange = sessions.filter((s) => dates.includes(s.date))
  const next = sessions.filter((s) => s.date >= today() && s.status !== 'cancelled')
  const clashing = next.filter((s) => clash.has(s.id))

  const change = (s, fn, text) => updateClass(s.cls.id, (c) => fn(c.sessions.find((x) => x.id === s.id), c), text)
  const cancel = async (s) => {
    const off = s.status === 'cancelled'
    if (off || (await confirm(`Cancel ${sessionName(s)}?`, `${niceDate(s.date)} at ${s.start}. You can restore it.`, 'Cancel session'))) change(s, (x) => { x.status = off ? 'scheduled' : 'cancelled' }, `${off ? 'Restored' : 'Cancelled'} ${sessionName(s)} on ${niceDate(s.date)}`)
  }
  const removeSeries = async (s) => await confirm('Delete the rest of this series?', `Sessions from ${niceDate(s.date)} without attendance are removed.`, 'Delete sessions') && updateClass(s.cls.id, (c) => { c.sessions = c.sessions.filter((x) => !(x.seriesId === s.seriesId && x.date >= s.date && !Object.keys(x.marks).length && !c.diary?.some((e) => e.sessionId === x.id))) }, 'Deleted a recurring series')

  const week = days.map((_, i) => shift(monday, i))

  return (
    <div className="space-y-4">
      {picked && shown[0] && shown[0].status !== 'archived' && <WeeklyTimetable key={picked} cls={shown[0]} />}

      <section className={`${panelBox} overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 p-3">
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Earlier" onClick={() => setDate(shift(date, view === 'day' ? -1 : -7))} className={`grid size-10 place-items-center rounded-lg border border-night/12 hover:border-night/35 ${ring}`}><ChevronLeft size={17} aria-hidden /></button>
            <button type="button" aria-label="Later" onClick={() => setDate(shift(date, view === 'day' ? 1 : 7))} className={`grid size-10 place-items-center rounded-lg border border-night/12 hover:border-night/35 ${ring}`}><ChevronRight size={17} aria-hidden /></button>
          </div>
          <div className="mr-auto">
            <h2 className="font-display text-lg leading-tight font-bold tracking-tight">{view === 'day' ? `${weekday(date)} ${niceDate(date)}` : `${niceDate(monday)} to ${niceDate(shift(monday, 5))}`}</h2>
            <p className="text-xs text-night/55">{inRange.length} {inRange.length === 1 ? 'session' : 'sessions'} · <button type="button" className={link} onClick={() => setDate(today())}>Today</button></p>
          </div>
          <Tabs label="View" value={view} onChange={setView} options={[['week', 'Week'], ['day', 'Day']]} />
          {!cls && <span className="[&>select]:!w-44 [&>select]:!rounded-lg"><Pick label="Class" value={picked} onChange={setPicked} options={[['', 'All classes'], ...classes.map(classOption)]} /></span>}
          <a className={`${action} !h-11 !text-sm`} href="/teacher/calendar"><CalendarDays size={15} aria-hidden /> Calendar view</a>
          <Button className="h-11 !rounded-lg" disabled={!classes.length} onClick={() => setPanel({ type: 'session' })}><Plus size={16} aria-hidden /> Add extra session</Button>
        </div>
        <div className="grid grid-cols-6 divide-x divide-night/8 border-t border-night/8">
          {week.map((d) => {
            const count = sessions.filter((s) => s.date === d && s.status !== 'cancelled').length
            const on = view === 'day' && d === date
            const holiday = holidays.some((h) => h.date === d)
            return (
              <button key={d} type="button" aria-pressed={on} onClick={() => { setDate(d); setView('day') }} className={`flex flex-col items-center gap-0.5 py-3 transition-colors ${on ? 'bg-night text-ink' : 'hover:bg-night/4'} ${ring}`}>
                <span className={`text-[11px] font-semibold tracking-wider uppercase ${on ? 'text-ink/60' : 'text-night/45'}`}>{weekday(d)}</span>
                <span className={`grid size-9 place-items-center rounded-full font-display text-lg font-bold tabular-nums ${d === today() && !on ? 'bg-mint' : ''}`}>{Number(d.slice(8))}</span>
                <span className={`text-[11px] ${on ? 'text-ink/60' : 'text-night/50'}`}>{holiday ? 'Holiday' : count ? `${count} ${count === 1 ? 'session' : 'sessions'}` : 'Free'}</span>
              </button>
            )
          })}
        </div>
      </section>

      {clashing.length > 0 && (
        <p role="alert" className={`${panelBox} flex items-center gap-3 px-4 py-3 text-sm`}>
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-danger/20"><AlertTriangle size={17} /></span>
          <span><strong className="block font-semibold">{clashing.length} upcoming sessions overlap</strong><span className="text-night/55">{[...new Set(clashing.map((s) => `${niceDate(s.date)} ${s.start}`))].slice(0, 4).join(', ')}</span></span>
        </p>
      )}

      {!inRange.length && <Empty>No sessions {view === 'day' ? 'on this day' : 'this week'}. {next[0] && <button type="button" className={link} onClick={() => setDate(next[0].date)}>Go to the next one, {niceDate(next[0].date)}</button>}</Empty>}

      {dates.map((d) => {
        const list = inRange.filter((s) => s.date === d)
        const holiday = holidays.find((h) => h.date === d)
        if (!list.length && !holiday) return null
        return (
          <section key={d} aria-label={`${weekday(d)} ${niceDate(d)}`}>
            <div className="mb-2 flex items-center gap-3 pt-1">
              <h3 className="font-display text-sm font-bold">{weekday(d)}, {niceDate(d)}</h3>
              {d === today() && <span className="rounded-md bg-mint px-2 py-0.5 text-[11px] font-bold">Today</span>}
              <span aria-hidden className="h-px flex-1 bg-night/10" />
              <span className="text-xs text-night/50">{list.length} {list.length === 1 ? 'session' : 'sessions'}</span>
            </div>
            {holiday && <p className={`${panelBox} mb-2 flex items-center gap-2 px-4 py-3 text-sm font-semibold`}><CalendarOff size={16} aria-hidden /> Holiday: {holiday.title}</p>}
            {list.length > 0 && (
              <ul className={`${panelBox} divide-y divide-night/8`}>
                {list.map((s) => {
                  const off = s.status === 'cancelled'
                  const clashes = clash.has(s.id)
                  return (
                    <li key={s.cls.id + s.id} className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-night/[0.025] ${off ? 'text-night/45' : ''}`}>
                      <p className="w-14 shrink-0 tabular-nums">
                        <span className={`block text-base font-bold ${off ? 'line-through' : ''}`}>{s.start}</span>
                        <span className="block text-xs text-night/45">{s.end}</span>
                      </p>
                      <CourseCover name={ART[data.classes.findIndex((c) => c.id === s.cls.id) % ART.length]} className={`size-12 !rounded-xl ${off ? 'opacity-40' : ''}`} />
                      <div className="min-w-48 flex-1">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{s.cls.subject}</span>
                          {s.delivery !== 'In-person' && <span className="rounded-md bg-mint/30 px-2 py-0.5 text-[11px] font-semibold">{s.delivery}</span>}
                          {off && <span className="rounded-md bg-danger/25 px-2 py-0.5 text-[11px] font-semibold">Cancelled</span>}
                          {clashes && <span className="flex items-center gap-1 rounded-md bg-danger/25 px-2 py-0.5 text-[11px] font-semibold"><AlertTriangle size={11} aria-hidden /> Time clash</span>}
                        </p>
                        <p className="text-xs text-night/55"><a className={`font-semibold text-night/75 hover:underline ${ring}`} href={`/teacher/class?id=${s.cls.id}`}>{group(s.cls)}</a> · {s.room || 'No room'} · {s.type}</p>
                        {[s.title, s.substitute && `Substitute: ${s.substitute}`, s.notes].filter(Boolean).map((t) => <p key={t} className="text-xs text-night/55">{t}</p>)}
                      </div>
                      <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
                        {!off && s.link && s.delivery !== 'In-person' && <a className={`${action} !border-night !bg-night text-ink`} href={s.link} target="_blank" rel="noreferrer"><Video size={13} aria-hidden /> Join</a>}
                        {s.recording && <a className={action} href={s.recording} target="_blank" rel="noreferrer">Recording</a>}
                        {!off && s.date <= today() && <a className={action} href={`/teacher/class?id=${s.cls.id}&tab=attendance&session=${s.id}`}>Attendance</a>}
                        {!off && <a className={action} href={`/teacher/teaching?class=${s.cls.id}&tab=${s.date <= today() ? 'diary' : 'planner'}&session=${s.id}`}>{s.date <= today() ? 'Diary' : 'Lesson plan'}</a>}
                        <button type="button" className={icon} aria-label="Edit session" title="Edit" onClick={() => setPanel({ type: 'session', session: s })}><Pencil size={15} aria-hidden /></button>
                        <button type="button" className={icon} aria-label={off ? 'Restore session' : 'Cancel session'} title={off ? 'Restore' : 'Cancel'} onClick={() => cancel(s)}>{off ? <RotateCcw size={15} aria-hidden /> : <X size={16} aria-hidden />}</button>
                        {s.seriesId && !s.slotKey && <button type="button" className={icon} aria-label="Delete series" title="Delete series" onClick={() => removeSeries(s)}><Trash2 size={15} aria-hidden /></button>}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}

      <div className="grid items-start gap-4 pt-2 lg:grid-cols-2">
        {!picked && classes.length > 0 && (
          <section className={`${panelBox} p-5`}>
            <h3 className="font-display font-bold">Weekly timetable</h3>
            <p className={`mb-3 ${note}`}>Choose a class to set its fixed days and times.</p>
            <span className="[&>select]:!w-full [&>select]:!max-w-none [&>select]:!rounded-lg"><Pick label="Class to set up" value="" onChange={setPicked} options={[['', 'Choose a class'], ...classes.map(classOption)]} /></span>
          </section>
        )}
        <section className={`${panelBox} p-5`}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <div><h3 className="font-display font-bold">Holidays</h3><p className={note}>The weekly timetable skips these dates.</p></div>
            <button type="button" className={action} onClick={() => setPanel({ type: 'holiday' })}><Plus size={14} aria-hidden /> Add holiday</button>
          </div>
          <ul className="divide-y divide-night/8">
            {holidays.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span><span className="inline-block w-28 font-semibold">{niceDate(h.date)}</span>{h.title}</span>
              <button type="button" className={link} onClick={() => update((s) => { s.holidays = s.holidays.filter((x) => x.id !== h.id); s.classes.forEach((c) => syncWeekly(c, s.holidays)) })}>Remove</button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {panel?.type === 'session' && <SessionForm classes={cls ? [cls] : classes} session={panel.session} initial={{ classId: picked || classes[0]?.id, date }} onClose={() => setPanel(null)} onSaved={(s) => setDate(s.date)} />}
      {panel?.type === 'holiday' && <FormDrawer title="Add a holiday" onClose={() => setPanel(null)} fields={[{ name: 'date', label: 'Date', type: 'date', required: true }, { name: 'title', label: 'Name', required: true }]} onSubmit={(v) => update((s) => { s.holidays.push({ id: uid(), ...v }); s.classes.forEach((c) => syncWeekly(c, s.holidays)) })} />}
    </div>
  )
}
