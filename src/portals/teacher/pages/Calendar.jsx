import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Card, Heading, ring } from '../../../components/portal/ui'
import { note } from '../components/kit'
import { today } from '../lib/grades'
import { useData } from '../services/teacherApi'
import { days, sessionName, shift } from '../components/sessionForm'
import { group } from '../lib/classes'

const kinds = { Class: 'bg-mint/50', Deadline: 'bg-warning/35', Exam: 'bg-rotation-3/35', Holiday: 'bg-danger/30' }

export default function Calendar() {
  const data = useData()
  const [month, setMonth] = useState(today().slice(0, 7))
  const [picked, setPicked] = useState(today())
  const events = data.classes.filter((c) => c.status !== 'archived').flatMap((c) => [
    ...c.sessions.filter((s) => s.status !== 'cancelled').map((s) => ({ date: s.date, time: s.start, kind: 'Class', title: `${group(c)} ${c.subject}: ${sessionName(s)}`, href: `/teacher/timetable?class=${c.id}` })),
    ...c.assignments.filter((a) => a.published).map((a) => ({ date: a.due.slice(0, 10), time: a.due.slice(11, 16), kind: 'Deadline', title: `${a.title} due`, href: `/teacher/class?id=${c.id}&tab=assignments&item=${a.id}` })),
    ...c.exams.filter((e) => e.published).map((e) => ({ date: e.start.slice(0, 10), time: e.start.slice(11, 16), kind: 'Exam', title: e.title, href: `/teacher/class?id=${c.id}&tab=assessments&item=${e.id}` })),
  ]).concat(data.holidays.map((h) => ({ date: h.date, time: '', kind: 'Holiday', title: h.title, href: '/teacher/timetable' })))
  const on = (d) => events.filter((e) => e.date === d).sort((a, b) => a.time.localeCompare(b.time))
  const first = `${month}-01`
  const start = shift(first, -((new Date(`${first}T12:00`).getDay() + 6) % 7))
  const cells = Array.from({ length: 42 }, (_, i) => shift(start, i))
  const move = (n) => setMonth(shift(`${month}-15`, n * 30).slice(0, 7))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Previous month" onClick={() => move(-1)} className={`grid size-10 place-items-center rounded-full border border-night/10 bg-white ${ring}`}><ChevronLeft size={17} aria-hidden /></button>
        <h2 className="font-display text-xl font-semibold">{new Date(`${first}T12:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h2>
        <button type="button" aria-label="Next month" onClick={() => move(1)} className={`grid size-10 place-items-center rounded-full border border-night/10 bg-white ${ring}`}><ChevronRight size={17} aria-hidden /></button>
      </div>
      <Card className="!p-2">
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-night/50">{[...days, 'Sun'].map((d) => <span key={d} className="py-1">{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d) => (
            <button key={d} type="button" aria-label={`${d}, ${on(d).length} events`} aria-pressed={d === picked} onClick={() => setPicked(d)}
              className={`flex min-h-14 min-w-0 flex-col items-stretch gap-0.5 rounded-xl border p-1 text-left sm:min-h-24 ${d === picked ? 'border-night' : 'border-night/6'} ${d.startsWith(month) ? '' : 'opacity-35'} ${ring}`}>
              <span className={`text-xs font-semibold ${d === today() ? 'self-start rounded-full bg-night px-1.5 text-ink' : ''}`}>{Number(d.slice(8))}</span>
              {on(d).slice(0, 3).map((e, i) => <span key={i} className={`h-1.5 truncate rounded-full sm:h-auto sm:rounded-md sm:px-1 sm:text-[11px] ${kinds[e.kind]}`}><span className="hidden sm:inline">{e.title}</span></span>)}
              {on(d).length > 3 && <span className="hidden text-[11px] text-night/50 sm:block">+{on(d).length - 3} more</span>}
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <Heading>{new Date(`${picked}T12:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</Heading>
        <ul className="divide-y divide-night/8">
          {on(picked).map((e, i) => <li key={i}><a href={e.href} className={`flex items-center gap-3 py-2.5 text-sm ${ring}`}><span className={`w-20 shrink-0 rounded-full px-2 py-1 text-center text-xs ${kinds[e.kind]}`}>{e.kind}</span><span className="tabular-nums">{e.time}</span><span className="min-w-0 truncate">{e.title}</span></a></li>)}
        </ul>
        {!on(picked).length && <p className={note}>Nothing on this day.</p>}
      </Card>
    </div>
  )
}
