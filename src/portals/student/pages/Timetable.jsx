import { Check, Coffee, FlaskConical, MapPin, Utensils, Video } from 'lucide-react'
import { useState } from 'react'
import { colours } from '../components/CourseCover'
import { Tabs } from '../components/ui'
import { courses, next, student, today, week } from '../data'

const names = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' }
const periods = [
  { time: '09:00', end: '10:00' },
  { time: '10:00', end: '11:00' },
  { pause: 'Short break', time: '11:00', end: '11:15', icon: Coffee },
  { time: '11:15', end: '12:15' },
  { pause: 'Lunch', time: '12:15', end: '02:00', icon: Utensils },
  { time: '02:00', end: '03:00' },
]
/* the data uses a college-day clock, so 02:00 means 2 PM */
const minutes = (t) => { const [h, m] = t.split(':').map(Number); return (h < 8 ? h + 12 : h) * 60 + m }
const clock = (t) => `${Number(t.split(':')[0])}:${t.split(':')[1]}`
const half = (t) => (minutes(t) < 720 ? 'AM' : 'PM')
const span = (p) => `${clock(p.time)} ${half(p.time)} to ${clock(p.end)} ${half(p.end)}`
const length = (p) => {
  const total = minutes(p.end) - minutes(p.time)
  return [total >= 60 && `${Math.floor(total / 60)} hr`, total % 60 && `${total % 60} min`].filter(Boolean).join(' ')
}

const course = (id) => courses.find((c) => c.id === id)
const slot = (day, time) => week[day].find(([t]) => t === time)
const placeIcon = (room) => (room === 'Online' ? Video : room.endsWith('lab') ? FlaskConical : MapPin)

/* Start time large, end time under it. */
const Time = ({ period }) => (
  <span aria-hidden className="block leading-tight whitespace-nowrap tabular-nums">
    <span className="block font-display text-base font-bold tracking-tight">{clock(period.time)}<span className="ml-1 text-[10px] font-medium text-night/45">{half(period.time)}</span></span>
    <span className="block text-[11px] text-night/45">to {clock(period.end)} {half(period.end)}</span>
  </span>
)

/* Today's classes are in full subject colour; other days are a quiet tint of the same colour. */
function Lesson({ day, period }) {
  const found = slot(day, period.time)
  if (!found) return <div className="grid h-(--row) min-h-15 place-items-center rounded-2xl border border-dashed border-night/15 text-xs text-night/40">Free</div>
  const [, id, room] = found
  const c = course(id)
  const [bright, deep] = colours[c.art]
  const live = day === today
  const isNext = live && period.time === next
  const Icon = placeIcon(room)
  return (
    <div
      className={`relative flex h-(--row) min-h-15 flex-col justify-center overflow-hidden rounded-2xl px-3 ${live ? 'text-white' : 'text-night'} ${isNext ? 'ring-2 ring-night ring-offset-2' : ''}`}
      style={{ background: live ? `linear-gradient(205deg, ${bright}, ${deep} 75%)` : `color-mix(in srgb, ${bright} 11%, white)` }}
    >
      {!live && <span aria-hidden className="absolute inset-y-2.5 left-0 w-1 rounded-r-full" style={{ background: bright }} />}
      <p className="truncate font-display text-[13px] leading-snug font-bold tracking-tight">{c.name}</p>
      <p className={`hidden truncate text-[11px] leading-snug [@media(min-height:760px)]:block ${live ? 'text-white/75' : 'text-night/50'}`}>{c.teacher}</p>
      <p className={`mt-0.5 flex items-center gap-1.5 text-xs whitespace-nowrap ${live ? 'text-white/90' : 'text-night/65'}`}>
        <Icon size={13} aria-hidden style={live ? undefined : { color: deep }} /> {room}
        {isNext && <span className="ml-auto rounded-full bg-white px-2 text-[10px] leading-4 font-semibold text-night">Next</span>}
      </p>
    </div>
  )
}

/* The next class, with the rest of today beside it. */
function UpNext() {
  const [, id, room] = slot(today, next)
  const c = course(id)
  const Icon = placeIcon(room)
  return (
    <section aria-label="Up next" className="relative isolate flex min-h-22 flex-wrap items-center justify-between gap-x-6 gap-y-3 overflow-hidden rounded-3xl bg-night px-5 py-3 text-ink">
      <div aria-hidden className="absolute -top-32 -left-10 -z-10 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.3),transparent)]" />
      <div className="min-w-0">
        <p className="text-xs font-medium text-mint">Up next, today at {clock(next)} {half(next)}</p>
        <h2 className="font-display text-xl font-bold tracking-tight">{c.name}</h2>
        <p className="flex items-center gap-1.5 text-xs text-ink/65"><Icon size={13} aria-hidden /> {room} with {c.teacher}</p>
      </div>
      <ol aria-label="Today's classes" className="flex gap-2 max-sm:w-full">
        {week[today].map(([time, courseId]) => {
          const isNext = time === next
          const done = minutes(time) < minutes(next)
          return (
            <li key={time} className={`min-w-0 flex-1 rounded-2xl px-3 py-2 sm:w-28 sm:flex-none ${isNext ? 'bg-mint text-night' : 'bg-white/8'}`}>
              <p className={`flex items-center justify-between gap-1 text-[11px] tabular-nums ${isNext ? '' : 'text-ink/55'}`}>{clock(time)}{done && <Check size={12} aria-label="Done" />}</p>
              <p className="truncate font-display text-sm font-bold">{course(courseId).code}</p>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export default function Timetable() {
  const [day, setDay] = useState(today)
  const all = Object.values(week).flat()

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-between gap-x-4 text-sm text-night/55">
        <p>{student.programme}, {student.semester}, {student.section}</p>
        <p>{all.length} classes a week, {all.filter(([, , r]) => r.endsWith('lab')).length} labs, {all.filter(([, , r]) => r === 'Online').length} online</p>
      </div>

      <UpNext />

      {/* full week on wide screens; --row splits the height left on screen between the four periods */}
      <section className="overflow-x-auto rounded-3xl border border-night/8 bg-white p-2 max-lg:hidden">
        <table className="[--row:max(3.75rem,calc((100svh-26.5rem)/4))] w-full min-w-[46rem] table-fixed border-separate border-spacing-1.5">
          <caption className="sr-only">Weekly timetable: classes for each period, Monday to Friday</caption>
          <thead>
            <tr>
              <th scope="col" className="w-24"><span className="sr-only">Time</span></th>
              {Object.keys(week).map((d) => (
                <th key={d} scope="col" className={`h-9 rounded-full font-display text-sm font-semibold ${d === today ? 'bg-night text-ink' : 'text-night/55'}`}>
                  {names[d]}{d === today && <span className="ml-2 inline-block size-1.5 rounded-full bg-mint align-middle"><span className="sr-only">Today</span></span>}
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
                  <td colSpan={5}>
                    <p className="flex items-center gap-3 text-[11px] leading-4 text-night/45 before:h-px before:flex-1 before:bg-night/10 after:h-px after:flex-1 after:bg-night/10">
                      <span className="flex items-center gap-1.5"><p.icon size={12} aria-hidden />{p.pause}, {length(p)}</span>
                    </p>
                  </td>
                ) : Object.keys(week).map((d) => <td key={d} className="align-top"><Lesson day={d} period={p} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* one day at a time on phones and tablets */}
      <div className="[--row:4.5rem] lg:hidden">
        <Tabs label="Day" value={day} onChange={setDay} options={Object.keys(week).map((d) => [d, d === today ? `${d}, today` : d])} />
        <ol className="mt-3 space-y-2.5 rounded-3xl bg-white p-3">
          {periods.map((p) => (
            <li key={p.time} className="flex items-center gap-3">
              <div className="w-20 shrink-0"><span className="sr-only">{span(p)}</span>{p.pause ? <span aria-hidden className="text-[10px] whitespace-nowrap text-night/40">{clock(p.time)} - {clock(p.end)}</span> : <Time period={p} />}</div>
              <div className="min-w-0 flex-1">
                {p.pause ? <p className="py-1 text-center text-xs text-night/45">{p.pause}, {length(p)}</p> : <Lesson day={day} period={p} />}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
