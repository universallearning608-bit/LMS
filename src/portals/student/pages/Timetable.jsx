import { CalendarClock, ChevronLeft, ChevronRight, FlaskConical, MapPin, Utensils, Video } from 'lucide-react'
import { useState } from 'react'
import { days, shift, weekday } from '../../teacher/components/sessionForm'
import { niceDate, today as todayDate } from '../../teacher/lib/grades'
import { useData } from '../../teacher/services/teacherApi'
import { tenant } from '../../teacher/services/tenant'
import { colours } from '../components/CourseCover'
import { Tabs, ring } from '../components/ui'
import { student } from '../data'
import { educatorOf, useMyClasses } from '../services/learning'

const ART = ['tree', 'database', 'chip', 'globe', 'solids', 'browser', 'speech'] // keys of CourseCover colours
const names = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }
const minutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const clock = (t) => { const [h, m] = t.split(':'); return `${h % 12 || 12}:${m}` }
const half = (t) => (minutes(t) < 720 ? 'AM' : 'PM')
const span = (p) => `${clock(p.time)} ${half(p.time)} to ${clock(p.end)} ${half(p.end)}`
const length = (p) => {
  const total = minutes(p.end) - minutes(p.time)
  return [total >= 60 && `${Math.floor(total / 60)} hr`, total % 60 && `${total % 60} min`].filter(Boolean).join(' ')
}

const mondayOf = (date) => shift(date, -((new Date(`${date}T12:00`).getDay() + 6) % 7))

/* The student's classes on the given dates, as the teachers have them: with cancelled, moved and extra ones.
   A class that only has a weekly pattern and no dated sessions shows the pattern. */
function useSlots() {
  const all = useData().classes
  const mine = useMyClasses().filter((c) => c.phase === 'active')
  return (dates) => mine.flatMap(({ cls }) => {
    const art = ART[all.findIndex((c) => c.id === cls.id) % ART.length]
    const pattern = cls.weekly?.length && !cls.sessions.some((s) => s.slotKey)
    const found = pattern
      ? dates.flatMap((date) => cls.weekly.filter((s) => s.day === weekday(date)).map((s) => ({ ...s, date })))
      : cls.sessions.filter((s) => dates.includes(s.date))
    return found.map((s) => ({
      key: `${cls.id} ${s.date} ${s.start}`, date: s.date, day: weekday(s.date), start: s.start, end: s.end, type: s.type ?? '', topic: s.title ?? '',
      change: s.status === 'cancelled' ? 'Cancelled' : s.movedFrom ? 'Moved' : !pattern && cls.weekly?.length && !s.slotKey ? 'Extra' : '', off: s.status === 'cancelled',
      room: s.delivery === 'Online' ? 'Online' : s.room || 'Room not set', name: cls.subject, code: cls.code, teacher: s.substitute || educatorOf(cls).name, art,
    }))
  }).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
}

/* the college's periods, any other time a class uses, and lunch */
function rowsOf(slots) {
  const times = new Map(tenant.periods)
  for (const s of slots) if (!times.has(s.start)) times.set(s.start, s.end)
  const rows = [...times].map(([time, end]) => ({ time, end }))
  if (!times.has('13:00')) rows.push({ pause: 'Lunch', time: '13:00', end: '14:00', icon: Utensils })
  return rows.sort((a, b) => a.time.localeCompare(b.time))
}

/* the first class still to finish, looking up to a week ahead */
function nextOf(slots) {
  const now = new Date().toTimeString().slice(0, 5)
  const date = todayDate()
  const found = slots.find((s) => !s.off && (s.date > date || (s.date === date && s.end > now)))
  return found && { ...found, ahead: found.date === date ? 0 : found.date === shift(date, 1) ? 1 : 2 }
}

const placeIcon = (room) => (room === 'Online' ? Video : /lab/i.test(room) ? FlaskConical : MapPin)

/* Start time large, end time under it. */
const Time = ({ period }) => (
  <span aria-hidden className="block leading-tight whitespace-nowrap tabular-nums">
    <span className="block font-display text-base font-bold tracking-tight">{clock(period.time)}<span className="ml-1 text-[10px] font-medium text-night/45">{half(period.time)}</span></span>
    <span className="block text-[11px] text-night/45">to {clock(period.end)} {half(period.end)}</span>
  </span>
)

/* White blocks with a subject dot; only the next class is filled. */
function Lesson({ day, period, slots, today, next }) {
  const found = slots.filter((s) => s.day === day && s.start === period.time)
  if (!found.length) return <div className="grid h-full min-h-15 place-items-center rounded-lg border border-dashed border-night/12 text-xs text-night/35">Free</div>
  return found.map((c) => {
    const [bright, deep] = colours[c.art]
    const isNext = next?.key === c.key
    const Icon = placeIcon(c.room)
    return (
      <div key={c.key} className={`mb-1 flex min-h-15 flex-col justify-center overflow-hidden rounded-lg border px-3 py-1.5 last:mb-0 transition-[border-color,box-shadow] duration-200 ${c.off ? 'opacity-60' : ''} ${isNext ? 'border-night bg-night text-ink shadow-md shadow-night/15' : `${day === today ? 'border-night/15 bg-night/4' : 'border-night/8 bg-white'} text-night hover:border-night/25 hover:shadow-md hover:shadow-night/5`}`}>
        <p className="flex items-center gap-2 font-display text-[13px] leading-snug font-bold tracking-tight">
          <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: bright }} /><span className={`truncate ${c.off ? 'line-through' : ''}`}>{c.name}</span>
          {c.change && <span className={`ml-auto shrink-0 rounded px-1.5 text-[10px] leading-4 text-night ${c.off ? 'bg-danger/25' : 'bg-mint/40'}`}>{c.change}</span>}
          {isNext && !c.change && <span className="ml-auto shrink-0 rounded bg-mint px-1.5 text-[10px] leading-4 text-night">Next</span>}
        </p>
        <p className={`truncate pl-4 text-[11px] leading-snug ${isNext ? 'text-ink/60' : 'text-night/45'}`}>{c.topic ? `${c.topic}, ` : ''}{c.teacher}</p>
        <p className={`mt-1 flex items-center gap-1.5 pl-4 text-[11px] font-medium whitespace-nowrap ${isNext ? 'text-ink/85' : ''}`} style={isNext ? undefined : { color: deep }}>
          <Icon size={12} aria-hidden /> <span className="truncate">{c.room}</span>
        </p>
      </div>
    )
  })
}

/* The next class, with the rest of that day beside it. */
function UpNext({ slots, next }) {
  const Icon = placeIcon(next.room)
  const when = next.ahead === 0 ? 'today' : next.ahead === 1 ? 'tomorrow' : `on ${names[next.day]}`
  return (
    <section aria-label="Up next" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border border-night/8 bg-white px-4 py-3 shadow-sm shadow-night/5 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-night text-mint"><CalendarClock size={18} /></span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-night/55">Up next, {when} at {clock(next.start)} {half(next.start)}</p>
          <h3 className="font-display text-lg leading-snug font-bold tracking-tight">{next.name}</h3>
          <p className="flex items-center gap-1.5 text-xs text-night/55"><Icon size={13} aria-hidden /> {next.room} with {next.teacher}</p>
        </div>
      </div>
      <ol aria-label={`${names[next.day]}'s classes`} className="flex divide-x divide-night/8 overflow-hidden rounded-lg border border-night/8 max-sm:w-full">
        {slots.filter((s) => s.date === next.date && !s.off).map((s) => (
          <li key={s.key} className={`min-w-0 flex-1 px-3 py-2 sm:w-24 sm:flex-none ${s.key === next.key ? 'bg-night text-ink' : 'bg-night/2'}`}>
            <p className={`text-[11px] tabular-nums ${s.key === next.key ? 'text-ink/65' : 'text-night/45'}`}>{clock(s.start)}</p>
            <p className="truncate font-display text-sm font-bold">{s.code}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default function Timetable() {
  const on = useSlots()
  const now = todayDate()
  const sunday = weekday(now) === 'Sun'
  const current = mondayOf(sunday ? shift(now, 1) : now) // on a Sunday the week ahead is the useful one
  const [monday, setMonday] = useState(current)
  const dates = Object.fromEntries(days.map((d, i) => [d, shift(monday, i)]))
  const slots = on(Object.values(dates))
  const today = days.find((d) => dates[d] === now) ?? ''
  const ahead = on(Array.from({ length: 8 }, (_, i) => shift(now, i)))
  const [day, setDay] = useState(today || 'Mon')
  const next = nextOf(ahead)
  const periods = rowsOf(slots)
  const held = slots.filter((s) => !s.off)
  const labs = held.filter((s) => /lab/i.test(s.room)).length
  const online = held.filter((s) => s.room === 'Online').length
  const step = `grid size-9 place-items-center rounded-lg border border-night/12 bg-white hover:border-night/35 ${ring}`

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div>
          <h2 className="font-display text-3xl font-bold tracking-tight">Timetable</h2>
          <p className="mt-1 text-sm text-night/55">{student.programme}, {student.semester}, {student.section}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-sm text-night/55">{held.length} {held.length === 1 ? 'class' : 'classes'}, {labs} {labs === 1 ? 'lab' : 'labs'}, {online} online</p>
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Previous week" className={step} onClick={() => setMonday(shift(monday, -7))}><ChevronLeft size={16} aria-hidden /></button>
            <p role="status" className="min-w-40 text-center text-sm font-semibold">{niceDate(monday)} to {niceDate(dates.Sat)}</p>
            <button type="button" aria-label="Next week" className={step} onClick={() => setMonday(shift(monday, 7))}><ChevronRight size={16} aria-hidden /></button>
            {monday !== current && <button type="button" className={`ml-1 text-sm font-medium underline underline-offset-4 ${ring}`} onClick={() => setMonday(current)}>This week</button>}
          </div>
        </div>
      </header>

      {next ? <UpNext slots={ahead} next={next} /> : <p className="rounded-2xl border border-dashed border-night/15 bg-white px-5 py-4 text-sm text-night/55">No classes in the next seven days.</p>}

      {/* full week on wide screens; --row splits the height left on screen between the four periods */}
      <section className="overflow-x-auto rounded-2xl border border-night/8 bg-white p-2 shadow-sm shadow-night/5 max-lg:hidden">
        <table className="h-px w-full min-w-[46rem] table-fixed border-separate border-spacing-1.5">
          <caption className="sr-only">Weekly timetable: classes for each period, Monday to Saturday</caption>
          <thead>
            <tr>
              <th scope="col" className="w-24"><span className="sr-only">Time</span></th>
              {days.map((d) => (
                <th key={d} scope="col" className={`h-9 border-b-2 font-display text-sm ${d === today ? 'border-night font-bold text-night' : 'border-night/8 font-semibold text-night/45'}`}>
                  {names[d]} <span className="font-normal text-night/45 tabular-nums">{Number(dates[d].slice(8))}</span>{d === today && <span className="ml-2 inline-block size-1.5 rounded-full bg-mint-deep align-middle"><span className="sr-only">Today</span></span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {periods.map((p) => (
              <tr key={p.time}>
                <th scope="row" className="pl-2 text-left font-normal">
                  <span className="sr-only">{span(p)}</span>
                  {p.pause ? <span aria-hidden className="block text-[10px] leading-none whitespace-nowrap text-night/40 tabular-nums">{clock(p.time)} - {clock(p.end)}</span> : <Time period={p} />}
                </th>
                {p.pause ? (
                  <td colSpan={days.length}>
                    <p className="flex items-center gap-3 text-[11px] leading-4 text-night/45 before:h-px before:flex-1 before:bg-night/10 after:h-px after:flex-1 after:bg-night/10">
                      <span className="flex items-center gap-1.5"><p.icon size={12} aria-hidden />{p.pause}, {length(p)}</span>
                    </p>
                  </td>
                ) : days.map((d) => <td key={d} className={`h-full rounded-lg align-top ${d === today ? 'bg-night/4' : ''}`}><Lesson day={d} period={p} slots={slots} today={today} next={next} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* one day at a time on phones and tablets */}
      <div className="lg:hidden">
        <Tabs label="Day" value={day} onChange={setDay} options={days.map((d) => [d, d === today ? `${d}, today` : d])} />
        <ol className="mt-3 space-y-2.5 rounded-2xl bg-white p-3">
          {periods.map((p) => (
            <li key={p.time} className="flex items-center gap-3">
              <div className="w-20 shrink-0"><span className="sr-only">{span(p)}</span>{p.pause ? <span aria-hidden className="text-[10px] whitespace-nowrap text-night/40">{clock(p.time)} - {clock(p.end)}</span> : <Time period={p} />}</div>
              <div className="min-w-0 flex-1">
                {p.pause ? <p className="py-1 text-center text-xs text-night/45">{p.pause}, {length(p)}</p> : <Lesson day={day} period={p} slots={slots} today={today} next={next} />}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
