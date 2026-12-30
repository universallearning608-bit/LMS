import { Clock, MapPin, Play, Video } from 'lucide-react'
import { Fragment, useEffect, useRef, useState } from 'react'
import Assessments from '../components/Assessments'
import Banner from '../components/Banner'
import { colours } from '../components/CourseCover'
import { Button, Drawer, ring } from '../components/ui'
import { courses, exams, quiz, student } from '../data'

const course = (id) => courses.find((c) => c.id === id)
const online = (exam) => exam.where.startsWith('Online')
const day = (iso) => new Date(`${iso}T00:00`)
const columns = 'sm:grid sm:grid-cols-[3.5rem_minmax(0,1fr)_6.5rem_7rem_3rem] sm:items-center sm:gap-3'

/* Days with no exam between two papers, so the schedule reads like a calendar. */
function freeDays(from, to) {
  const days = []
  for (const d = day(from); ; ) {
    d.setDate(d.getDate() + 1)
    if (d >= day(to)) return days
    days.push(d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', ''))
  }
}

function countdown(iso) {
  const n = Math.round((day(iso) - new Date().setHours(0, 0, 0, 0)) / 86400000)
  if (n < 0) return 'Done'
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days`
}

/* One line of the schedule: date, paper, time, venue, marks. */
function Row({ exam, selected, onSelect }) {
  const c = course(exam.course)
  const [bright, deep] = colours[c.art]
  const [date, time] = exam.when.split(', ')
  const [weekday, number, month] = date.split(' ')
  const Icon = online(exam) ? Video : MapPin
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex w-full gap-3 rounded-2xl border-2 p-2 text-left transition-colors duration-150 ${columns} ${selected ? '' : 'border-transparent hover:bg-night/4'} ${ring}`}
      style={selected ? { borderColor: bright, background: `color-mix(in srgb, ${bright} 9%, white)` } : undefined}
    >
      <span className="grid w-14 shrink-0 place-items-center self-start rounded-xl py-1.5 text-white" style={{ background: `linear-gradient(205deg, ${bright}, ${deep} 85%)` }}>
        <span className="text-[11px] leading-tight">{weekday}</span>
        <span className="font-display text-xl leading-none font-bold tabular-nums">{number}</span>
        <span className="text-[11px] leading-tight">{month}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[15px] leading-snug font-bold tracking-tight">{c.name}</span>
        <span className="block text-xs text-night/55">{c.code}, {exam.title}</span>
        <span className="mt-1 block text-xs text-night/70 sm:hidden">{time}, {exam.where}, {exam.marks} marks</span>
      </span>
      <span className="text-sm leading-tight font-semibold tabular-nums max-sm:hidden">
        {time}
        <span className="block text-xs font-normal text-night/50">to {exam.ends}</span>
      </span>
      <span className="flex items-start gap-1.5 text-xs leading-snug text-night/70 max-sm:hidden">
        <Icon size={13} aria-hidden className="mt-0.5 shrink-0" style={{ color: deep }} />
        {exam.where}
      </span>
      <span className="text-right font-display text-base font-bold tabular-nums max-sm:hidden">{exam.marks}</span>
    </button>
  )
}

/* Everything about the chosen paper. */
function Details({ exam }) {
  const [view, setView] = useState('Syllabus')
  const c = course(exam.course)
  const [bright, deep] = colours[c.art]
  const rules = online(exam)
    ? ['Join from a laptop with a steady connection.', 'Log in 10 minutes early.', 'You get one attempt. Do not refresh the page.']
    : ['Carry your college ID card and hall ticket.', 'Use a blue or black pen.', 'Phones and smart watches are not allowed in the hall.']
  return (
    <>
      <div className="rounded-2xl px-4 py-3 text-white" style={{ background: `linear-gradient(205deg, ${bright}, ${deep} 80%)` }}>
        <h3 className="font-display text-lg leading-snug font-bold tracking-tight">{c.name}</h3>
        <p className="text-xs text-white/80">{exam.title}, set by {c.teacher}</p>
      </div>
      <dl className="grid grid-cols-3 gap-2 px-2 py-3">
        {[['Report by', exam.report], ['Duration', `${exam.mins} min`], ['Max marks', exam.marks]].map(([name, value]) => (
          <div key={name}>
            <dt className="text-[11px] text-night/50">{name}</dt>
            <dd className="font-display text-sm font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div role="group" aria-label="Exam details" className="flex gap-1 rounded-full bg-night/5 p-1">
        {['Syllabus', 'Pattern', 'On the day'].map((name) => (
          <button key={name} type="button" aria-pressed={view === name} onClick={() => setView(name)} className={`h-8 flex-1 rounded-full text-xs font-semibold ${view === name ? 'bg-night text-ink' : 'text-night/60 hover:text-night'} ${ring}`}>
            {name}
          </button>
        ))}
      </div>
      <ul className="min-h-36 divide-y divide-night/8 px-2 text-sm">
        {view === 'On the day'
          ? rules.map((rule) => <li key={rule} className="py-2.5 text-night/70">{rule}</li>)
          : (view === 'Syllabus' ? exam.syllabus : exam.pattern).map(([name, text]) => (
              <li key={name} className="flex gap-3 py-2.5">
                <span className="w-18 shrink-0 text-xs leading-5 font-semibold" style={{ color: deep }}>{name}</span>
                <span className="text-night/75">{text}</span>
              </li>
            ))}
      </ul>
    </>
  )
}

export default function Exams() {
  const [view, setView] = useState('online')
  const tab = `h-9 rounded-full px-4 text-sm text-night/60 aria-pressed:bg-night aria-pressed:text-ink ${ring}`
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Exams" className="flex w-fit gap-1 rounded-full border border-night/8 bg-white p-1">
        {[['online', 'Quizzes and exams'], ['schedule', 'Exam schedule']].map(([key, text]) => <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)} className={tab}>{text}</button>)}
      </div>
      {view === 'online' ? <Assessments /> : <Schedule />}
    </div>
  )
}

function Schedule() {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState(exams[0].course)
  const details = useRef(null)
  const [first] = exams // the data is in date order
  const chosen = exams.find((e) => e.course === picked)
  const written = exams.filter((e) => !online(e)).length
  const total = exams.reduce((n, e) => n + e.marks, 0)

  const select = (id) => {
    setPicked(id)
    // on narrow screens the details sit below the schedule
    if (window.matchMedia('(max-width: 1023px)').matches) details.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-between gap-x-4 text-sm text-night/55">
        <p>{student.programme}, {student.semester}, {student.section}</p>
        <p>{exams.length} exams, {written} in the hall, {exams.length - written} online, {total} marks in all</p>
      </div>

      <Banner
        label="Next exam"
        eyebrow={`Next exam, ${first.when}`}
        title={course(first.course).name}
        detail={`${first.title}. Report by ${first.report}.`}
        figures={[['Starts in', countdown(first.date)], ['Hall and seat', first.where.replace('Hall ', '').replace(', seat ', ', ')]]}
      />

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr]">
        <section aria-label="Exam schedule" className="rounded-3xl border border-night/8 bg-white p-2">
          <div aria-hidden className={`hidden border-b border-night/8 px-2.5 pt-1 pb-2 text-xs text-night/45 ${columns}`}>
            <span>Date</span><span>Paper</span><span>Time</span><span>Venue</span><span className="text-right">Marks</span>
          </div>
          <div className="space-y-1 sm:pt-1">
            {exams.map((e, i) => (
              <Fragment key={e.course}>
                {i > 0 && freeDays(exams[i - 1].date, e.date).map((d) => (
                  <p key={d} className="flex items-center gap-3 px-2.5 text-xs text-night/45">
                    {d}, no exam
                    <span aria-hidden className="h-px flex-1 border-t border-dashed border-night/20" />
                  </p>
                ))}
                <Row exam={e} selected={e.course === picked} onSelect={() => select(e.course)} />
              </Fragment>
            ))}
          </div>
        </section>

        <section ref={details} aria-label="Exam details" aria-live="polite" className="scroll-mb-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 rounded-3xl border border-night/8 bg-white p-2">
          <Details key={chosen.course} exam={chosen} />
        </section>
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-mint py-3 pr-3 pl-5 text-night lg:col-start-1">
          <div>
            <h2 className="font-display text-base font-bold tracking-tight">Practice quiz</h2>
            <p className="text-xs text-night/65">{quiz.length} questions, 3 minutes. Does not count towards marks.</p>
          </div>
          <Button onClick={() => setOpen(true)}><Play size={14} fill="currentColor" aria-hidden /> Start quiz</Button>
        </section>
      </div>
      {open && <Quiz onClose={() => setOpen(false)} />}
    </div>
  )
}

function Quiz({ onClose }) {
  const [answers, setAnswers] = useState({})
  const [sent, setSent] = useState(false)
  const [left, setLeft] = useState(180)
  const done = sent || left === 0

  useEffect(() => {
    if (done) return undefined
    const tick = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000)
    return () => clearInterval(tick)
  }, [done])

  return (
    <Drawer title="Practice quiz" onClose={onClose}>
      <p className="flex items-center gap-2 text-sm font-semibold tabular-nums">
        <Clock size={16} aria-hidden />
        {done ? `You scored ${quiz.filter((q, i) => answers[i] === q.answer).length} out of ${quiz.length}` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`}
      </p>
      {quiz.map((q, i) => (
        <fieldset key={q.q} disabled={done} className="mt-5">
          <legend className="mb-2 text-sm font-semibold">{i + 1}. {q.q}</legend>
          {q.options.map((option, n) => (
            <label key={option} className={`mb-2 flex items-center gap-3 rounded-2xl border p-3 text-sm ${done && n === q.answer ? 'border-mint-deep bg-mint/25' : 'border-night/10'}`}>
              <input type="radio" name={`q${i}`} checked={answers[i] === n} onChange={() => setAnswers((a) => ({ ...a, [i]: n }))} className="accent-night" /> {option}
            </label>
          ))}
        </fieldset>
      ))}
      <Button className="mt-4 w-full" disabled={done || Object.keys(answers).length < quiz.length} onClick={() => setSent(true)}>Submit answers</Button>
    </Drawer>
  )
}
