import { Check, Clock, Minus, Plus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { colours } from '../components/CourseCover'
import { ring } from '../components/ui'
import HistoryList from '../components/AttendanceHistory'
import { useMyAttendance } from '../components/myAttendance'
import { student } from '../data'

const GOAL = 75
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

/* One subject as a column: its height is the percentage. Choosing it opens its details underneath. */
function Column({ c, selected, onSelect }) {
  const [bright, deep] = colours[c.art]
  const short = needed(c) > 0
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${c.name}, ${attendance(c)}% attendance`}
      className={`group flex min-w-0 flex-col items-center rounded-2xl px-1 pt-2 pb-1.5 text-center transition-colors duration-150 ${selected ? '' : 'hover:bg-night/4'} ${ring}`}
      style={selected ? { background: `color-mix(in srgb, ${bright} 12%, white)` } : undefined}
    >
      <span className="relative block h-(--plot) w-full max-w-20 overflow-hidden rounded-2xl" style={{ background: `color-mix(in srgb, ${bright} 13%, white)` }}>
        <span className="absolute inset-x-0 bottom-0 flex items-end justify-center rounded-2xl pb-2.5 text-white transition-[filter] duration-150 group-hover:brightness-110" style={{ height: `${attendance(c)}%`, background: `linear-gradient(180deg, ${bright}, ${deep})` }}>
          <span className="font-display text-lg leading-none font-bold tabular-nums max-sm:text-sm">{attendance(c)}%</span>
        </span>
      </span>
      <span className="mt-1.5 font-display text-[13px] leading-tight font-bold tracking-tight max-sm:hidden">{c.name}</span>
      <span className="mt-1.5 text-[11px] font-bold sm:hidden">{c.code}</span>
      <span className={`text-[11px] leading-tight ${short ? 'font-semibold text-[#a8330a]' : 'text-night/50'}`}>
        {short ? `${needed(c)} short` : spare(c) ? `Can miss ${spare(c)}` : 'Miss none'}
      </span>
    </button>
  )
}

/* Every subject together: a big ring on the dark panel. */
function Overall({ attended, held, onTrack, overall, subjects }) {
  return (
    <section aria-label="Overall" className="relative isolate flex items-center justify-center gap-6 overflow-hidden rounded-3xl bg-night p-4 text-ink lg:flex-col lg:gap-3 lg:text-center">
      <div aria-hidden className="absolute -top-24 -right-20 -z-10 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.32),transparent)]" />
      <span role="progressbar" aria-label="Overall attendance" aria-valuenow={overall} aria-valuemin={0} aria-valuemax={100} className="relative grid size-[clamp(7.5rem,calc(100svh-35rem),11rem)] shrink-0 place-items-center">
        <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r="43" fill="none" strokeWidth="9" className="stroke-white/10" />
          <circle cx="50" cy="50" r="43" fill="none" strokeWidth="9" strokeLinecap="round" pathLength="100" strokeDasharray={`${overall} 100`} className="stroke-mint" />
        </svg>
        <span>
          <span className="block text-center font-display text-3xl leading-none font-bold tracking-tighter tabular-nums">{overall}%</span>
          <span className="block text-center text-[11px] text-ink/55">overall</span>
        </span>
      </span>
      <div>
        <p className="font-display text-base font-bold">{onTrack} of {subjects} on track</p>
        <p className="text-xs text-ink/60">{attended} of {held} classes attended</p>
      </div>
    </section>
  )
}

function Stepper({ label, value, onChange }) {
  const button = `grid size-7 place-items-center rounded-full bg-white text-night disabled:opacity-35 ${ring}`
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

/* The chosen subject in one strip: what to do, what happened, what could happen. */
function Details({ c }) {
  const [attend, setAttend] = useState(0)
  const [miss, setMiss] = useState(0)
  const [bright, deep] = colours[c.art]
  const after = ((c.attended + attend) / (c.held + attend + miss)) * 100
  return (
    <>
      <div className="flex flex-col justify-between gap-2 rounded-2xl p-4 text-white" style={{ background: `linear-gradient(205deg, ${bright}, ${deep} 80%)` }}>
        <div>
          <h3 className="font-display text-lg leading-snug font-bold tracking-tight">{c.name}</h3>
          <p className="text-xs text-white/80">{c.code}, {c.teacher}</p>
        </div>
        <p className="font-display text-base leading-snug font-bold">{advice(c)}{needed(c) ? ' to reach 75%' : ''}.</p>
        <p className="text-xs text-white/80">{c.attended} attended, {c.held - c.attended} missed, {c.held} held</p>
      </div>

      <div className="flex flex-col justify-center gap-3 px-2 py-1">
        <div>
          <h4 className="text-xs font-semibold">Last {c.recent.length} classes</h4>
          <ol className="mt-1.5 grid grid-cols-10 gap-1">
            {c.recent.map((mark, i) => (
              <li key={i} className={`grid h-7 place-items-center rounded-md ${mark === 'A' ? 'bg-rotation-2/45' : mark === 'L' ? 'bg-warning/50' : 'bg-mint/40'}`}>
                {mark === 'A' ? <X size={13} aria-hidden /> : mark === 'L' ? <Clock size={13} aria-hidden /> : <Check size={13} aria-hidden />}
                <span className="sr-only">{mark === 'A' ? 'Absent' : mark === 'L' ? 'Late' : 'Present'}</span>
              </li>
            ))}
          </ol>
        </div>
        <ul aria-label="Classes each week" className="grid grid-cols-5 gap-1 text-center">
          {DAYS.map((day) => {
            const time = c.slots[day]
            return (
              <li key={day} className={`rounded-lg py-1 ${time ? 'bg-night text-ink' : 'bg-night/5 text-night/35'}`}>
                <span className="block text-[11px] font-semibold">{day}</span>
                <span className="block text-[10px] tabular-nums">{time ?? 'None'}</span>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="flex flex-col justify-center gap-2 rounded-2xl bg-night/5 p-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold">Plan ahead</h4>
          <p aria-live="polite" className={`font-display text-3xl leading-none font-bold tracking-tight tabular-nums ${after < GOAL ? 'text-[#a8330a]' : ''}`}>{Math.round(after)}%</p>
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
    // on narrow screens the details sit below the dials
    if (window.matchMedia('(max-width: 1023px)').matches) details.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  if (!chosen) return <p className="rounded-3xl border border-night/8 bg-white p-5 text-sm text-night/60">No attendance has been recorded for you yet.</p>

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-between gap-x-4 text-sm text-night/55">
        <p>{student.programme}, {student.semester}, {student.section}</p>
        <p>75% in each subject is needed to sit exams. Late counts as attended.</p>
      </div>

      {low.length > 0 && (
        <p role="alert" className="rounded-2xl bg-danger/30 px-4 py-3 text-sm font-medium">
          Attendance shortage: {low.map((c) => `${c.name} is ${c.percent}%, attend the next ${needed(c)} classes`).join('. ')}.
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <Overall attended={attended} held={held} overall={overall} subjects={subjects.length} onTrack={subjects.length - low.length} />
        <section aria-label="Subjects" className="rounded-3xl border border-night/8 bg-white p-2 [--plot:clamp(9rem,calc(100svh-31.5rem),20rem)]">
          <div className="relative">
            <div className="grid gap-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${subjects.length}, minmax(0, 1fr))` }}>
              {subjects.map((c) => <Column key={c.id} c={c} selected={c.id === chosen.id} onSelect={() => select(c.id)} />)}
            </div>
            {/* the 75% line runs across every column */}
            <div aria-hidden className="pointer-events-none absolute inset-x-1 top-[calc(0.5rem+var(--plot)*0.25)] border-t-2 border-dashed border-night/55">
              <span className="absolute -top-2.5 left-0 rounded-full bg-night px-2 py-0.5 text-[10px] font-bold text-ink">75%</span>
            </div>
          </div>
        </section>
      </div>

      <section ref={details} aria-label="Subject details" className="grid scroll-mb-24 gap-2 rounded-3xl border border-night/8 bg-white p-2 lg:grid-cols-[15rem_minmax(0,1fr)_17rem]">
        <Details key={chosen.id} c={chosen} />
      </section>

      <HistoryList subjects={subjects} />
    </div>
  )
}
