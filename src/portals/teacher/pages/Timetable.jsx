import { AlertTriangle, ChevronLeft, ChevronRight, Plus, Video } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Heading, Tabs, ring } from '../../../components/portal/ui'
import { Bar, Chip, Empty, FormDrawer, Pick, link, note } from '../components/kit'
import WeeklyTimetable, { syncWeekly } from '../components/weeklyTimetable'
import SessionForm, { days, sessionName, shift, weekday } from '../components/sessionForm'
import { classOption, group } from '../lib/classes'
import { conflicts, niceDate, today } from '../lib/grades'
import { confirm } from '../services/notify'
import { uid, update, updateClass, useData } from '../services/teacherApi'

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

  return (
    <div className="space-y-4">
      {picked && shown[0] && shown[0].status !== 'archived' ? <WeeklyTimetable key={picked} cls={shown[0]} />
        : classes.length > 0 && (
          <Card>
            <Heading>Weekly timetable</Heading>
            <div className="flex flex-wrap items-center gap-3"><p className={note}>Choose a class to set its fixed days and times.</p><Pick label="Class to set up" value="" onChange={setPicked} options={[['', 'Choose a class'], ...classes.map(classOption)]} /></div>
          </Card>
        )}
      <Bar>
        <div className="mr-auto flex flex-wrap items-center gap-2">
          <Tabs label="View" value={view} onChange={setView} options={[['week', 'Week'], ['day', 'Day']]} />
          {!cls && <Pick label="Class" value={picked} onChange={setPicked} options={[['', 'All classes'], ...classes.map(classOption)]} />}
        </div>
        <a className={link} href="/teacher/calendar">Calendar view</a>
        <Button disabled={!classes.length} onClick={() => setPanel({ type: 'session' })}><Plus size={16} aria-hidden /> Add extra session</Button>
      </Bar>
      {clashing.length > 0 && <p role="alert" className="rounded-2xl bg-danger/20 px-4 py-3 text-sm"><AlertTriangle size={15} className="mr-1.5 inline" aria-hidden />{clashing.length} upcoming sessions overlap: {[...new Set(clashing.map((s) => `${niceDate(s.date)} ${s.start}`))].slice(0, 4).join(', ')}.</p>}
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Earlier" onClick={() => setDate(shift(date, view === 'day' ? -1 : -7))} className={`grid size-10 place-items-center rounded-full border border-night/10 bg-white ${ring}`}><ChevronLeft size={17} aria-hidden /></button>
        <p className="text-center text-sm font-semibold">{view === 'day' ? `${weekday(date)} ${niceDate(date)}` : `${niceDate(monday)} to ${niceDate(shift(monday, 5))}`} <button type="button" className={`ml-3 ${link}`} onClick={() => setDate(today())}>Today</button></p>
        <button type="button" aria-label="Later" onClick={() => setDate(shift(date, view === 'day' ? 1 : 7))} className={`grid size-10 place-items-center rounded-full border border-night/10 bg-white ${ring}`}><ChevronRight size={17} aria-hidden /></button>
      </div>
      {holidays.filter((h) => dates.includes(h.date)).map((h) => <p key={h.id}><Chip tone="warn">Holiday {niceDate(h.date)}: {h.title}</Chip></p>)}
      {!inRange.length ? <Empty>No sessions {view === 'day' ? 'on this day' : 'this week'}. {next[0] && <button type="button" className={link} onClick={() => setDate(next[0].date)}>Go to the next one, {niceDate(next[0].date)}</button>}</Empty> : (
        <Card className="overflow-x-auto !p-0">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead><tr className="border-b border-night/8 text-night/50">{['Day', 'Time', 'Class', 'Subject', 'Room', 'Session', ''].map((h, i) => <th key={i} scope="col" className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-night/6">
              {inRange.map((s) => {
                const off = s.status === 'cancelled'
                return (
                  <tr key={s.cls.id + s.id} className={clash.has(s.id) ? 'bg-danger/10' : off ? 'text-night/45' : ''}>
                    <td className="px-4 py-3 whitespace-nowrap"><span className="font-semibold">{weekday(s.date)}</span> {Number(s.date.slice(8))}</td>
                    <td className={`px-4 py-3 whitespace-nowrap tabular-nums ${off ? 'line-through' : ''}`}>{s.start} to {s.end}</td>
                    <td className="px-4 py-3 whitespace-nowrap"><a className={link} href={`/teacher/class?id=${s.cls.id}`}>{group(s.cls)}</a></td>
                    <td className="px-4 py-3">{s.cls.subject}{s.title && <span className="block text-night/50">{s.title}</span>}{s.substitute && <span className="block text-night/50">Substitute: {s.substitute}</span>}{s.notes && <span className="block text-night/50">{s.notes}</span>}</td>
                    <td className="px-4 py-3">{s.room || '-'}</td>
                    <td className="px-4 py-3"><span className="flex flex-wrap gap-1"><Chip>{s.type}</Chip>{s.delivery !== 'In-person' && <Chip tone="good">{s.delivery}</Chip>}{off && <Chip tone="bad">Cancelled</Chip>}{clash.has(s.id) && <Chip tone="bad">Time clash</Chip>}</span></td>
                    <td className="px-4 py-3"><span className="flex flex-wrap justify-end gap-x-3 gap-y-1">
                      {!off && s.link && s.delivery !== 'In-person' && <a className={link} href={s.link} target="_blank" rel="noreferrer"><Video size={13} className="mr-1 inline" aria-hidden />Join</a>}
                      {s.recording && <a className={link} href={s.recording} target="_blank" rel="noreferrer">Recording</a>}
                      {!off && s.date <= today() && <a className={link} href={`/teacher/class?id=${s.cls.id}&tab=attendance&session=${s.id}`}>Attendance</a>}
                      {!off && <a className={link} href={`/teacher/teaching?class=${s.cls.id}&tab=${s.date <= today() ? 'diary' : 'planner'}&session=${s.id}`}>{s.date <= today() ? 'Diary' : 'Lesson plan'}</a>}
                      <button type="button" className={link} onClick={() => setPanel({ type: 'session', session: s })}>Edit</button>
                      <button type="button" className={link} onClick={() => cancel(s)}>{off ? 'Restore' : 'Cancel'}</button>
                      {s.seriesId && !s.slotKey && <button type="button" className={link} onClick={() => removeSeries(s)}>Delete series</button>}
                    </span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      )}

      <Card>
        <div className="mb-3 flex items-center justify-between gap-3"><Heading>Holidays</Heading><Button variant="light" onClick={() => setPanel({ type: 'holiday' })}><Plus size={15} aria-hidden /> Add holiday</Button></div>
        <ul className="divide-y divide-night/8">
          {holidays.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span><span className="inline-block w-28 font-semibold">{niceDate(h.date)}</span>{h.title}</span>
              <button type="button" className={link} onClick={() => update((s) => { s.holidays = s.holidays.filter((x) => x.id !== h.id); s.classes.forEach((c) => syncWeekly(c, s.holidays)) })}>Remove</button>
            </li>
          ))}
        </ul>
        <p className={`mt-2 ${note}`}>The weekly timetable skips these dates.</p>
      </Card>

      {panel?.type === 'session' && <SessionForm classes={cls ? [cls] : classes} session={panel.session} initial={{ classId: picked || classes[0]?.id, date }} onClose={() => setPanel(null)} onSaved={(s) => setDate(s.date)} />}
      {panel?.type === 'holiday' && <FormDrawer title="Add a holiday" onClose={() => setPanel(null)} fields={[{ name: 'date', label: 'Date', type: 'date', required: true }, { name: 'title', label: 'Name', required: true }]} onSubmit={(v) => update((s) => { s.holidays.push({ id: uid(), ...v }); s.classes.forEach((c) => syncWeekly(c, s.holidays)) })} />}
    </div>
  )
}
