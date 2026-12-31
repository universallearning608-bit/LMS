import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { ring } from '../../../components/portal/ui'
import { today } from '../lib/grades'
import { useData } from '../services/teacherApi'
import { days, sessionName, shift } from '../components/sessionForm'
import { group } from '../lib/classes'

const kinds = {
  Class: { plural: 'Classes', dot: 'bg-mint-deep', tint: 'bg-mint/25' },
  Deadline: { plural: 'Deadlines', dot: 'bg-rotation-2', tint: 'bg-rotation-2/15' },
  Exam: { plural: 'Exams', dot: 'bg-rotation-4', tint: 'bg-rotation-4/15' },
  Holiday: { plural: 'Holidays', dot: 'bg-rotation-3', tint: 'bg-rotation-3/20' },
}
const panel = 'rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5'
const square = `grid size-10 place-items-center rounded-lg border border-night/12 hover:border-night/35 ${ring}`

export default function Calendar() {
  const data = useData()
  const [month, setMonth] = useState(today().slice(0, 7))
  const [picked, setPicked] = useState(today())
  const [off, setOff] = useState([])
  const events = data.classes.filter((c) => c.status !== 'archived').flatMap((c) => [
    ...c.sessions.filter((s) => s.status !== 'cancelled').map((s) => ({ date: s.date, time: s.start, kind: 'Class', title: `${group(c)} ${c.subject}: ${sessionName(s)}`, href: `/teacher/timetable?class=${c.id}` })),
    ...c.assignments.filter((a) => a.published).map((a) => ({ date: a.due.slice(0, 10), time: a.due.slice(11, 16), kind: 'Deadline', title: `${a.title} due`, href: `/teacher/class?id=${c.id}&tab=assignments&item=${a.id}` })),
    ...c.exams.filter((e) => e.published).map((e) => ({ date: e.start.slice(0, 10), time: e.start.slice(11, 16), kind: 'Exam', title: e.title, href: `/teacher/class?id=${c.id}&tab=assessments&item=${e.id}` })),
  ]).concat(data.holidays.map((h) => ({ date: h.date, time: '', kind: 'Holiday', title: h.title, href: '/teacher/timetable' })))
  const on = (d) => events.filter((e) => e.date === d && !off.includes(e.kind)).sort((a, b) => a.time.localeCompare(b.time))
  const first = `${month}-01`
  const start = shift(first, -((new Date(`${first}T12:00`).getDay() + 6) % 7))
  const cells = Array.from({ length: 42 }, (_, i) => shift(start, i))
  const move = (n) => setMonth(shift(`${month}-15`, n * 30).slice(0, 7))

  const agenda = on(picked)
  const flip = (k) => setOff(off.includes(k) ? off.filter((x) => x !== k) : [...off, k])
  const goToday = () => { setMonth(today().slice(0, 7)); setPicked(today()) }

  return (
    <div className="space-y-4">
      <div className={`${panel} flex flex-wrap items-center gap-3 p-3`}>
        <div className="flex gap-1">
          <button type="button" aria-label="Previous month" onClick={() => move(-1)} className={square}><ChevronLeft size={17} aria-hidden /></button>
          <button type="button" aria-label="Next month" onClick={() => move(1)} className={square}><ChevronRight size={17} aria-hidden /></button>
        </div>
        <h2 className="font-display text-xl font-bold tracking-tight">{new Date(`${first}T12:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h2>
        <button type="button" onClick={goToday} className={`h-9 rounded-lg border border-night/12 px-3 text-xs font-semibold hover:border-night/35 ${ring}`}>Today</button>
        <div className="ml-auto flex flex-wrap gap-1.5" role="group" aria-label="Show on calendar">
          {Object.entries(kinds).map(([k, v]) => (
            <button key={k} type="button" aria-pressed={!off.includes(k)} onClick={() => flip(k)} className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${off.includes(k) ? 'border-night/8 text-night/40' : 'border-night/15'} ${ring}`}>
              <span aria-hidden className={`size-2 rounded-full ${off.includes(k) ? 'bg-night/20' : v.dot}`} />{v.plural}
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_15rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className={`${panel} overflow-hidden`}>
          <div className="grid grid-cols-7 border-b border-night/8 bg-night/[0.025] text-center text-[11px] font-semibold tracking-wider text-night/45 uppercase">{[...days, 'Sun'].map((d) => <span key={d} className="py-2.5">{d}</span>)}</div>
          <div className="grid grid-cols-7 gap-px bg-night/8">
            {cells.map((d) => {
              const list = on(d)
              const count = (k) => list.filter((e) => e.kind === k).length
              const lessons = count('Class')
              const marks = [['Exam', (n) => (n === 1 ? '1 exam' : `${n} exams`)], ['Deadline', (n) => `${n} due`], ['Holiday', () => 'Holiday']].filter(([k]) => count(k))
              const inMonth = d.startsWith(month)
              return (
                <button key={d} type="button" aria-label={`${d}, ${list.length} events`} aria-pressed={d === picked} onClick={() => setPicked(d)}
                  className={`relative flex min-h-16 min-w-0 flex-col items-stretch gap-1 p-1 text-left transition-colors sm:min-h-24 xl:p-1.5 ${inMonth ? 'bg-white hover:bg-[color-mix(in_srgb,var(--color-night)_3%,white)]' : 'bg-[color-mix(in_srgb,var(--color-night)_3%,white)] text-night/35'} ${d === picked ? 'z-10 ring-2 ring-night ring-inset' : ''} ${ring}`}>
                  <span className={`grid size-6 place-items-center rounded-full text-xs font-bold tabular-nums ${d === today() ? 'bg-night text-mint' : ''}`}>{Number(d.slice(8))}</span>
                  <span className={`flex min-w-0 flex-col gap-1 ${inMonth ? '' : 'opacity-50'}`}>
                    {marks.map(([k, say]) => (
                      <span key={k} className={`h-1.5 truncate rounded-md text-[11px] font-semibold text-night sm:h-auto sm:px-1 sm:py-0.5 xl:px-1.5 ${kinds[k].tint}`}><span className="max-sm:hidden">{say(count(k))}</span></span>
                    ))}
                  </span>
                  {lessons > 0 && (
                    <span className="mt-auto flex items-center gap-1 text-[11px] text-night/55">
                      <span aria-hidden className={`size-1.5 shrink-0 rounded-full max-xl:hidden ${kinds.Class.dot}`} />
                      <span className="truncate max-sm:hidden">{lessons} {lessons === 1 ? 'class' : 'classes'}</span>
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <aside aria-live="polite" className={`${panel} overflow-hidden lg:sticky lg:top-24`}>
          <div className="flex items-center gap-3 border-b border-night/8 p-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-night font-display text-2xl font-bold text-mint tabular-nums">{Number(picked.slice(8))}</span>
            <div>
              <h3 className="font-display leading-tight font-bold">{new Date(`${picked}T12:00`).toLocaleDateString('en-IN', { weekday: 'long' })}</h3>
              <p className="text-xs text-night/55">{new Date(`${picked}T12:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} · {agenda.length} {agenda.length === 1 ? 'item' : 'items'}</p>
            </div>
          </div>
          {agenda.length ? (
            <ul className="max-h-[32rem] space-y-1.5 overflow-y-auto p-3">
              {agenda.map((e, i) => (
                <li key={i}>
                  <a href={e.href} className={`block rounded-xl border border-night/8 p-3 transition-colors hover:border-night/30 ${ring}`}>
                    <span className="flex items-center justify-between gap-2 text-[11px] font-semibold text-night/55">
                      <span className="flex items-center gap-1.5"><span aria-hidden className={`size-2 rounded-full ${kinds[e.kind].dot}`} />{e.kind}</span>
                      <span className="tabular-nums">{e.time || 'All day'}</span>
                    </span>
                    <span className="mt-1 block text-sm leading-snug font-semibold">{e.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : <p className="px-4 py-10 text-center text-sm text-night/50">Nothing on this day.</p>}
        </aside>
      </div>
    </div>
  )
}
