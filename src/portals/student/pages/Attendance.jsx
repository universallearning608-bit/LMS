import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { colours } from '../components/CourseCover'
import { ring } from '../components/ui'
import HistoryList from '../components/AttendanceHistory'
import { useMyAttendance } from '../components/myAttendance'
import { monthName } from '../../teacher/components/attendance/model'
import { student } from '../data'

const GOAL = 75
const card = 'rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5'
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const attendance = (c) => c.percent
// classes to attend in a row to reach the goal, and classes that can be missed while staying on it
const needed = (c) => Math.max(0, 3 * c.held - 4 * c.attended)
const spare = (c) => Math.max(0, Math.floor((4 * c.attended) / 3) - c.held)
function advice(c) {
  if (needed(c)) return `Attend the next ${needed(c)} classes`
  if (!spare(c)) return 'Do not miss the next class'
  return `You can miss ${spare(c)} more`
}

/* A percentage ring with the 75% goal marked on it. */
function Ring({ value, short, className, stroke = 8, children }) {
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`}>
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r="44" fill="none" strokeWidth={stroke} className="stroke-night/8" />
        <circle cx="50" cy="50" r="44" fill="none" strokeWidth={stroke} pathLength="100" strokeDasharray={`${value} 100`} className={short ? 'stroke-rotation-2' : 'stroke-night'} />
        <line x1="90" y1="50" x2="98" y2="50" strokeWidth="2.5" className={value >= GOAL ? 'stroke-white' : 'stroke-night/60'} transform={`rotate(${GOAL * 3.6} 50 50)`} />
      </svg>
      {children}
    </span>
  )
}

/* One subject in the selector. */
function Subject({ c, selected, onSelect }) {
  const short = needed(c) > 0
  return (
    <button type="button" onClick={onSelect} aria-pressed={selected} aria-label={`${c.name}, ${attendance(c)}% attendance`} className={`${card} flex flex-col items-center px-2 py-3 text-center transition-[border-color,box-shadow] duration-200 ${selected ? '!border-night ring-1 ring-night' : 'hover:border-night/25 hover:shadow-md'} ${ring}`}>
      <Ring value={attendance(c)} short={short} className="size-16">
        <span className={`font-display text-sm font-bold tabular-nums ${short ? 'text-[#a8330a]' : ''}`}>{attendance(c)}%</span>
      </Ring>
      <span className="mt-2 line-clamp-2 min-h-8 text-xs leading-4 font-semibold">{c.name}</span>
      <span className={`mt-1 text-[11px] ${short ? 'font-semibold text-[#a8330a]' : 'text-night/45'}`}>{short ? `${needed(c)} short` : spare(c) ? `Can miss ${spare(c)}` : 'Miss none'}</span>
    </button>
  )
}

/* Every subject together, in one summary card. */
function Overall({ attended, held, onTrack, overall, subjects, low }) {
  return (
    <section aria-label="Overall" className={`${card} overflow-hidden`}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4 p-5 sm:px-6">
        <Ring value={overall} short={overall < GOAL} className="size-28" stroke={9}>
          <span className="text-center"><span className="block font-display text-2xl leading-none font-bold tracking-tight tabular-nums">{overall}%</span><span className="text-[11px] text-night/50">overall</span></span>
        </Ring>
        <dl className="grid min-w-72 flex-1 grid-cols-3 divide-x divide-night/8">
          {[['Subjects on track', `${onTrack} of ${subjects}`], ['Classes attended', attended], ['Classes missed', held - attended]].map(([name, value]) => (
            <div key={name} className="flex flex-col-reverse px-4"><dt className="text-xs text-night/50">{name}</dt><dd className="font-display text-2xl font-bold tabular-nums">{value}</dd></div>
          ))}
        </dl>
      </div>
      {low.length > 0 && (
        <p role="alert" className="flex items-start gap-3 border-t border-night/8 bg-rotation-2/10 px-5 py-3 text-sm sm:px-6">
          <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-rotation-2" />
          <span><strong>Attendance shortage.</strong> {low.map((c) => `${c.name} is ${c.percent}%, attend the next ${needed(c)} classes`).join('. ')}.</span>
        </p>
      )}
    </section>
  )
}

const MARKS = {
  P: { name: 'Present', cell: 'bg-mint/45' },
  OD: { name: 'On duty', cell: 'bg-mint/45' },
  L: { name: 'Late', cell: 'bg-warning/45' },
  A: { name: 'Absent', cell: 'bg-rotation-2/45' },
}
const RANK = { P: 1, OD: 1, L: 2, A: 3 }

/* The month at a glance: each class day is shaded by how it was marked. */
function Calendar({ c }) {
  const months = [...new Set(c.history.map((h) => h.date.slice(0, 7)))].sort()
  const [at, setAt] = useState(months.length - 1)
  const month = months[at]
  const [year, number] = month.split('-').map(Number)
  const blank = (new Date(year, number - 1, 1).getDay() + 6) % 7
  const days = new Date(year, number, 0).getDate()
  const sessions = c.history.filter((h) => h.date.startsWith(month))
  const arrow = `grid size-8 place-items-center rounded-lg border border-night/10 hover:border-night/30 disabled:opacity-30 ${ring}`
  return (
    <section aria-label="Attendance calendar" className={`${card} overflow-hidden`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-night/8 px-5 py-3">
        <div><h3 className="font-display text-base font-bold tracking-tight">{c.name}</h3><p className="text-xs text-night/50">{c.code}, {c.teacher}</p></div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous month" disabled={at === 0} onClick={() => setAt(at - 1)} className={arrow}><ChevronLeft size={15} aria-hidden /></button>
          <p aria-live="polite" className="min-w-28 text-center text-sm font-semibold">{monthName(month)}</p>
          <button type="button" aria-label="Next month" disabled={at === months.length - 1} onClick={() => setAt(at + 1)} className={arrow}><ChevronRight size={15} aria-hidden /></button>
        </div>
      </header>
      <div className="px-5 py-4">
        <div aria-hidden className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-night/40">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}</div>
        <ol className="mt-1.5 grid grid-cols-7 gap-1.5">
          {Array.from({ length: blank }, (_, i) => <li key={`blank-${i}`} aria-hidden />)}
          {Array.from({ length: days }, (_, i) => {
            const date = `${month}-${String(i + 1).padStart(2, '0')}`
            const list = sessions.filter((h) => h.date === date)
            const worst = [...list].sort((a, b) => RANK[b.mark] - RANK[a.mark])[0]?.mark
            const label = list.map((h) => MARKS[h.mark]?.name).join(', ')
            return (
              <li key={date} title={label || undefined} className={`flex h-12 flex-col justify-between rounded-lg px-2 py-1 ${worst ? MARKS[worst].cell : 'border border-night/6 text-night/35'}`}>
                <span className="text-xs font-semibold tabular-nums">{i + 1}</span>
                {worst && <span aria-hidden className="self-end text-[10px] font-bold">{worst}{list.length > 1 && ` ×${list.length}`}</span>}
                {label && <span className="sr-only">{label}</span>}
              </li>
            )
          })}
        </ol>
      </div>
      <footer className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-night/8 px-5 py-3 text-xs text-night/55">
        {Object.entries(MARKS).map(([key, m]) => <span key={key} className="flex items-center gap-1.5"><span aria-hidden className={`size-3 rounded ${m.cell}`} />{m.name} <strong className="text-night tabular-nums">{sessions.filter((h) => h.mark === key).length}</strong></span>)}
        <span className="ml-auto">{DAYS.filter((d) => c.slots[d]).map((d) => `${d} ${c.slots[d]}`).join(', ')}</span>
      </footer>
    </section>
  )
}

function Stepper({ label, value, onChange }) {
  const button = `grid size-8 place-items-center rounded-lg border border-night/10 bg-white text-night hover:border-night/30 disabled:opacity-35 ${ring}`
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-night/65">{label}</span>
      <span className="flex items-center gap-2">
        <button type="button" aria-label={`${label}: one fewer`} disabled={value === 0} onClick={() => onChange(value - 1)} className={button}><Minus size={14} aria-hidden /></button>
        <span className="w-5 text-center text-sm font-bold tabular-nums">{value}</span>
        <button type="button" aria-label={`${label}: one more`} disabled={value === 30} onClick={() => onChange(value + 1)} className={button}><Plus size={14} aria-hidden /></button>
      </span>
    </div>
  )
}

/* The chosen subject: what to do and what could happen. */
function Details({ c }) {
  const [attend, setAttend] = useState(0)
  const [miss, setMiss] = useState(0)
  const after = ((c.attended + attend) / (c.held + attend + miss)) * 100
  return (
    <>
      <div className="border-b border-night/8 px-5 py-4">
        <p className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${needed(c) ? 'bg-rotation-2/20' : 'bg-night/4'}`}>{advice(c)}{needed(c) ? ' to reach 75%' : ''}.</p>
        <p className="mt-2 text-xs text-night/50">{c.attended} attended, {c.held - c.attended} missed, {c.held} held</p>
      </div>
      <dl className="grid grid-cols-2 divide-x divide-night/8 border-b border-night/8">
        {[['Lectures', c.lectures], ['Practicals', c.practicals]].map(([name, t]) => (
          <div key={name} className="flex flex-col-reverse px-5 py-3"><dt className="text-xs text-night/50">{name}{t.held > 0 && `, ${t.attended} of ${t.held}`}</dt><dd className="font-display text-xl font-bold tabular-nums">{t.held ? `${t.percent}%` : '-'}</dd></div>
        ))}
      </dl>
      <div className="space-y-3 px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold">Plan ahead</h4>
          <p aria-live="polite" className={`font-display text-2xl leading-none font-bold tracking-tight tabular-nums ${after < GOAL ? 'text-[#a8330a]' : ''}`}>{Math.round(after)}%</p>
        </div>
        <Stepper label="Classes I will attend" value={attend} onChange={setAttend} />
        <Stepper label="Classes I will miss" value={miss} onChange={setMiss} />
      </div>
    </>
  )
}

export default function Attendance() {
  const { subjects, held, attended, overall, low } = useMyAttendance()
  const [picked, setPicked] = useState('')
  const details = useRef(null)
  const chosen = subjects.find((c) => c.id === picked) ?? [...subjects].sort((a, b) => attendance(a) - attendance(b))[0]

  const select = (id) => {
    setPicked(id)
    // on narrow screens the calendar sits below the subjects
    if (window.matchMedia('(max-width: 1023px)').matches) details.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  if (!chosen) return <p className="rounded-2xl border border-night/8 bg-white p-5 text-sm text-night/60">No attendance has been recorded for you yet.</p>

  return (
    <div className="space-y-4">
      <div className="-mt-2 flex flex-wrap justify-between gap-x-4 text-sm text-night/55">
        <p>{student.programme}, {student.semester}, {student.section}</p>
        <p>75% in each subject is needed to sit exams. Late counts as attended.</p>
      </div>

      <Overall attended={attended} held={held} overall={overall} subjects={subjects.length} onTrack={subjects.length - low.length} low={low} />

      <section aria-label="Subjects" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {subjects.map((c) => <Subject key={c.id} c={c} selected={c.id === chosen.id} onSelect={() => select(c.id)} />)}
      </section>

      <div ref={details} className="grid scroll-mb-24 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Calendar key={chosen.id} c={chosen} />
        <section aria-label="Subject details" className={`${card} overflow-hidden`}>
          <Details key={chosen.id} c={chosen} />
        </section>
      </div>

      <HistoryList subjects={subjects} />
    </div>
  )
}
