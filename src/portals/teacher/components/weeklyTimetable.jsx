/* The fixed week of a class: which periods, Monday to Saturday, it is taught in. Saving it puts a dated
   session on the timetable for every week until the academic year ends, so attendance has something to
   be recorded against. */
import { useState } from 'react'
import { Button, Card, Heading, ring } from '../../../components/portal/ui'
import { classTitle, group } from '../lib/classes'
import { niceDate, today } from '../lib/grades'
import { confirm, toast } from '../services/notify'
import { uid, update, useData } from '../services/teacherApi'
import { tenant } from '../services/tenant'
import { field, note } from './kit'
import { days, deliveries, shift, types, weekday } from './sessionForm'

const thisMonday = () => shift(today(), -((new Date().getDay() + 6) % 7))
const at = (slot) => `${slot.day} ${slot.start}`

/* Makes the dated sessions from this week onwards agree with cls.weekly. Sessions with attendance or a diary entry,
   cancellations and one-off changes are left as the teacher made them. */
export function syncWeekly(cls, holidays) {
  if (!cls.weekly) return
  const from = thisMonday()
  const wanted = new Map()
  for (let date = from; date <= tenant.yearEnd; date = shift(date, 1)) {
    if (holidays.some((h) => h.date === date)) continue
    for (const slot of cls.weekly) if (slot.day === weekday(date)) wanted.set(`${date} ${slot.start}`, { date, slot })
  }
  cls.sessions = cls.sessions.filter((s) => {
    if (!s.slotKey || s.slotKey < from || Object.keys(s.marks).length || cls.diary?.some((e) => e.sessionId === s.id)) { wanted.delete(s.slotKey); return true }
    const match = wanted.get(s.slotKey)
    if (!match) return false
    wanted.delete(s.slotKey)
    const { type, delivery, room, link, end } = match.slot
    if (!s.edited && s.status !== 'cancelled') Object.assign(s, { type, delivery, room, link, end })
    return true
  })
  for (const [slotKey, { date, slot }] of wanted) {
    const { day, ...details } = slot
    cls.sessions.push({ ...details, date, slotKey, id: uid(), seriesId: `weekly ${day} ${slot.start}`, title: '', notes: '', recording: '', substitute: '', status: 'scheduled', marks: {} })
  }
}

export default function WeeklyTimetable({ cls, classes, onPick }) {
  const data = useData()
  const [slots, setSlots] = useState(() => cls.weekly ?? [])
  const [off, setOff] = useState(() => cls.noClass ?? [])
  const [brush, setBrush] = useState(() => ({ type: 'Lecture', delivery: 'In-person', room: cls.weekly?.[0]?.room ?? cls.classroom ?? '', link: '' }))
  const set = (name) => (e) => setBrush({ ...brush, [name]: e.target.value })
  const needsRoom = brush.delivery !== 'Online'
  const needsLink = brush.delivery !== 'In-person'
  const ready = (!needsRoom || brush.room.trim()) && (!needsLink || /^https?:\/\/\S+$/i.test(brush.link.trim()))
  const others = data.classes.filter((c) => c.id !== cls.id && c.status !== 'archived')
  const busy = (day, start) => others.find((c) => c.weekly?.some((s) => s.day === day && s.start === start))
  const saved = JSON.stringify([cls.weekly ?? [], cls.noClass ?? []])
  const changed = JSON.stringify([slots, off]) !== saved

  const pick = async (e) => {
    const id = e.target.value
    if (!changed || await confirm('Switch class without saving?', `The changes to ${cls.subject} will be lost.`, 'Switch class')) onPick(id)
  }
  const toggle = (day, [start, end]) => {
    const here = slots.find((s) => s.day === day && s.start === start)
    if (here) return setSlots(slots.filter((s) => s !== here))
    if (!ready) return toast(needsLink && !brush.link.trim() ? 'Enter the meeting link first.' : needsRoom && !brush.room.trim() ? 'Enter the room or lab first.' : 'Start the link with http:// or https://', 'bad')
    setSlots([...slots, { day, start, end, type: brush.type, delivery: brush.delivery, room: needsRoom ? brush.room.trim() : '', link: needsLink ? brush.link.trim() : '' }].sort((a, b) => days.indexOf(a.day) - days.indexOf(b.day) || a.start.localeCompare(b.start)))
  }
  const noClass = (day) => {
    if (off.includes(day)) return setOff(off.filter((d) => d !== day))
    setOff([...off, day])
    setSlots(slots.filter((s) => s.day !== day))
  }
  const save = () => update((d) => {
    const c = d.classes.find((x) => x.id === cls.id)
    c.weekly = slots
    c.noClass = off
    syncWeekly(c, d.holidays)
    c.log = [{ at: new Date().toISOString(), text: 'Saved the weekly timetable' }, ...c.log]
    toast(slots.length ? `Weekly timetable saved until ${niceDate(tenant.yearEnd)}` : 'Weekly timetable cleared')
  })

  return (
    <Card>
      <Heading>Weekly timetable</Heading>
      <p className={note}>Set the room and type, then tap your periods. They repeat every week until {niceDate(tenant.yearEnd)}, except holidays.</p>
      <div className={`my-4 grid grid-cols-1 gap-3 ${onPick ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
        {onPick && <label className="text-sm font-medium">Class<select className={field} value={cls.id} onChange={pick}>{classes.map((c) => <option key={c.id} value={c.id}>{classTitle(c)}</option>)}</select></label>}
        <label className="text-sm font-medium">Session type<select className={field} value={brush.type} onChange={set('type')}>{types.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="text-sm font-medium">Delivery mode<select className={field} value={brush.delivery} onChange={set('delivery')}>{deliveries.map((t) => <option key={t}>{t}</option>)}</select></label>
        {needsRoom && <label className="text-sm font-medium">Room or lab<input className={field} value={brush.room} onChange={set('room')} placeholder="LH-204" /></label>}
        {needsLink && <label className="text-sm font-medium">Online meeting link<input type="url" className={field} value={brush.link} onChange={set('link')} placeholder="https://" /></label>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[46rem] border-separate border-spacing-1 text-center text-xs">
          <thead><tr className="text-night/50">
            <th scope="col" className="text-left font-medium">Day</th>
            {tenant.periods.map(([start, end]) => <th key={start} scope="col" className="font-medium tabular-nums">{start}<br />{end}</th>)}
            <th scope="col" className="font-medium">No class</th>
          </tr></thead>
          <tbody>
            {days.map((day) => (
              <tr key={day}>
                <th scope="row" className="pr-2 text-left text-sm font-semibold">{day}</th>
                {tenant.periods.map((period) => {
                  const slot = slots.find((s) => s.day === day && s.start === period[0])
                  const taken = busy(day, period[0])
                  return (
                    <td key={period[0]}>
                      <button type="button" disabled={off.includes(day) || (Boolean(taken) && !slot)} aria-pressed={Boolean(slot)} aria-label={`${day} ${period[0]} to ${period[1]}${taken ? `, taken by ${group(taken)}` : ''}`}
                        onClick={() => toggle(day, period)} title={slot ? `${slot.type}, ${slot.room || slot.delivery}` : taken ? `${taken.subject}, ${group(taken)}` : 'Free'}
                        className={`h-12 w-full min-w-16 overflow-hidden rounded-xl border border-night/10 bg-white px-1 leading-tight aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink disabled:bg-night/5 disabled:text-night/40 ${ring}`}>
                        {slot ? <><span className="block font-semibold">{slot.type}</span><span className="block truncate opacity-70">{slot.room || slot.delivery}</span></> : taken ? group(taken) : off.includes(day) ? '-' : '+'}
                      </button>
                    </td>
                  )
                })}
                <td><input type="checkbox" className="size-4 accent-night" aria-label={`No class on ${day}`} checked={off.includes(day)} onChange={() => noClass(day)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className={note}>{slots.length ? `${slots.length} periods a week: ${slots.map(at).join(', ')}` : 'No periods chosen.'}</p>
        <Button disabled={!changed} onClick={save}>Save weekly timetable</Button>
      </div>
    </Card>
  )
}
