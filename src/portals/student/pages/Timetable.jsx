import { Coffee, FlaskConical, MapPin, Utensils, Video } from 'lucide-react'
import { useState } from 'react'
import { Card, Tabs, tones } from '../components/ui'
import { courses, student, week } from '../data'

const today = 'Thu' // sample day, the same one Home shows
const next = '02:00'
const names = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' }
const periods = [
  { time: '09:00', end: '10:00', label: 'Period 1' },
  { time: '10:00', end: '11:00', label: 'Period 2' },
  { pause: 'Short break', time: '11:00', end: '11:15', icon: Coffee },
  { time: '11:15', end: '12:15', label: 'Period 3' },
  { pause: 'Lunch', time: '12:15', end: '02:00', icon: Utensils },
  { time: '02:00', end: '03:00', label: 'Period 4' },
]
/* the data uses a college-day clock, so 02:00 means 2 PM */
const minutes = (t) => { const [h, m] = t.split(':').map(Number); return (h < 8 ? h + 12 : h) * 60 + m }
const clock = (t) => `${Number(t.split(':')[0])}:${t.split(':')[1]}`
const half = (t) => (minutes(t) < 720 ? 'AM' : 'PM')
const length = (p) => {
  const total = minutes(p.end) - minutes(p.time)
  return [total >= 60 && `${Math.floor(total / 60)} hr`, total % 60 && `${total % 60} min`].filter(Boolean).join(' ')
}
const Time = ({ value, big }) => (
  <span className="whitespace-nowrap tabular-nums">
    <span className={`font-display font-semibold tracking-tight ${big ? 'text-base' : 'text-sm'}`}>{clock(value)}</span>
    <span className="ml-1 text-[10px] font-medium text-night/55">{half(value)}</span>
  </span>
)

/* start on top, end below, so the span reads at a glance */
function Slot({ period }) {
  if (period.pause) {
    return (
      <span className="block text-[10px] leading-none font-medium whitespace-nowrap text-night/60 tabular-nums">
        {clock(period.time)} - {clock(period.end)} {half(period.end)}
      </span>
    )
  }
  return (
    <span className="flex h-(--row) min-h-16 flex-col items-center justify-center rounded-2xl bg-ink px-1 py-1 leading-tight">
      <Time value={period.time} big />
      <span className="text-[10px] text-night/45">to</span>
      <Time value={period.end} big />
    </span>
  )
}

const course = (id) => courses.find((c) => c.id === id)
const slot = (day, time) => week[day].find(([t]) => t === time)
const Place = ({ room }) => {
  const Icon = room === 'Online' ? Video : room.endsWith('lab') ? FlaskConical : MapPin
  return <span className="flex items-center gap-1.5 text-xs text-night/65"><Icon size={13} aria-hidden /> {room}</span>
}

export default function Timetable() {
  const [day, setDay] = useState(today)
  const all = Object.values(week).flat()

  const lesson = (d, p) => {
    const found = slot(d, p.time)
    if (!found) return <div className="grid h-(--row) min-h-16 place-items-center rounded-2xl border border-dashed border-night/15 text-xs text-night/45">Free period</div>
    const [, id, room] = found
    const c = course(id)
    const isNext = d === today && p.time === next
    return (
      <div className={`flex h-(--row) min-h-16 flex-col justify-center gap-0.5 rounded-2xl px-3 py-1.5 ${tones[c.tone]} ${isNext ? 'ring-2 ring-night ring-inset' : ''}`}>
        <span className="truncate font-display text-[13px] leading-snug font-semibold tracking-tight">{c.name}</span>
        <span className="truncate text-[11px] leading-snug text-night/55">{c.teacher}</span>
        <span className="flex items-center justify-between gap-2">
          <Place room={room} />
          {isNext && <span className="rounded-full bg-night px-2 text-[10px] leading-4 font-medium text-mint">Next</span>}
        </span>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="font-display text-xl font-semibold tracking-tight">Weekly timetable</h2>
          <p className="text-sm text-night/60">{student.programme}, {student.semester}, {student.section}</p>
        </div>
        <p className="rounded-full border border-night/8 bg-white px-4 py-1.5 text-sm">
          {all.length} classes a week, {all.filter(([, , r]) => r.endsWith('lab')).length} labs, {all.filter(([, , r]) => r === 'Online').length} online
        </p>
      </div>

      {/* full week on wide screens; --row splits the height left on screen between the four periods */}
      <Card className="overflow-x-auto !p-2 max-lg:hidden">
        <table className="[--row:max(4rem,calc((100svh-21.25rem)/4))] w-full min-w-[46rem] table-fixed border-separate border-spacing-1">
          <caption className="sr-only">Classes for each period, Monday to Friday</caption>
          <thead>
            <tr>
              <th scope="col" className="w-24 text-xs font-medium text-night/45">Time</th>
              {Object.keys(week).map((d) => (
                <th key={d} scope="col" className={`h-10 rounded-xl font-display text-sm font-semibold ${d === today ? 'bg-night text-ink' : 'bg-ink'}`}>
                  {names[d]}{d === today && <span className="block text-[10px] leading-tight font-normal text-mint">Today</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {periods.map((p) => (
              <tr key={p.time}>
                <th scope="row" className="font-normal">
                  <span className="sr-only">{clock(p.time)} {half(p.time)} to {clock(p.end)} {half(p.end)}</span>
                  <span aria-hidden className="block"><Slot period={p} /></span>
                </th>
                {p.pause ? (
                  <td colSpan={5} className="rounded-xl bg-[repeating-linear-gradient(-45deg,rgb(21_22_26/0.045)_0_8px,transparent_8px_16px)] text-center text-xs leading-none text-night/55">
                    <p.icon size={13} className="mr-2 inline" aria-hidden />{p.pause}, {length(p)}
                  </td>
                ) : Object.keys(week).map((d) => <td key={d} className="align-top">{lesson(d, p)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* one day at a time on phones and tablets */}
      <div className="lg:hidden">
        <Tabs label="Day" value={day} onChange={setDay} options={Object.keys(week).map((d) => [d, d === today ? `${d}, today` : d])} />
        <ol className="mt-3 space-y-2 rounded-3xl bg-white p-3">
          {periods.map((p) => (
            <li key={p.time} className="flex gap-3">
              <div className="w-20 shrink-0"><Slot period={p} /></div>
              <div className="min-w-0 flex-1">
                {p.pause ? <p className="rounded-xl bg-ink py-2.5 text-center text-xs text-night/55">{p.pause}, {length(p)}</p> : lesson(day, p)}
              </div>
            </li>
          ))}
        </ol>
      </div>

    </div>
  )
}
