import { Check, Eye, EyeOff, GraduationCap, Mail, Phone, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Button, ring } from '../components/ui'
import { courses, sgpa, student } from '../data'
import { tenant } from '../../teacher/services/tenant'

const card = 'rounded-3xl border border-night/8 bg-white p-5'
const title = 'font-display text-base font-bold tracking-tight'

const attended = Math.round((courses.reduce((n, c) => n + c.attended, 0) / courses.reduce((n, c) => n + c.held, 0)) * 100)

/* The student's ID card. */
function Identity() {
  return (
    <section aria-label="Student ID" className="relative isolate flex flex-col overflow-hidden rounded-3xl bg-night p-6 text-ink lg:col-span-4">
      <div aria-hidden className="absolute -top-32 -left-24 -z-10 size-96 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.32),transparent)]" />
      <p className="flex justify-between gap-3 text-xs text-ink/60"><span>{tenant.name}</span><span>Student ID</span></p>
      <div className="mt-6 flex flex-col items-center text-center">
        <span aria-hidden className="grid size-24 place-items-center rounded-full bg-mint font-display text-3xl font-bold text-night ring-8 ring-white/8">{student.initials}</span>
        <h2 className="mt-5 font-display text-2xl font-bold tracking-tight">{student.name}</h2>
        <p className="mt-1 text-sm text-ink/60">{student.programme}</p>
        <p className="mt-3 rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold tracking-wide tabular-nums">{student.register}</p>
      </div>
      <dl className="mt-auto grid grid-cols-2 divide-x divide-white/10 border-t border-white/10 pt-4 text-center max-lg:mt-6">
        {[['Attendance', `${attended}%`, '/student/attendance'], [`${sgpa.at(-1)[0]} GPA`, sgpa.at(-1)[1], '/student/results']].map(([term, value, href]) => (
          <div key={term} className="flex flex-col-reverse">
            <dt className="text-xs text-ink/60"><a href={href} className="underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-mint">{term}</a></dt>
            <dd className="font-display text-2xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Details() {
  const rows = [
    [GraduationCap, 'Class', `${student.semester}, ${student.section}`],
    [UserRound, 'Faculty advisor', student.advisor],
    [Mail, 'College email', student.email],
    [Phone, 'Phone', student.phone],
  ]
  return (
    <section aria-label="Your details" className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={title}>Your details</h2>
        <p className="text-sm text-night/55">Something wrong? <a href="/student/messages" className={`font-semibold text-night underline underline-offset-2 ${ring}`}>Message your advisor</a></p>
      </div>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        {rows.map(([Icon, term, value]) => (
          <div key={term} className="flex min-w-0 items-center gap-3 rounded-2xl bg-night/4 p-3">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-night text-mint"><Icon size={17} /></span>
            <div className="min-w-0">
              <dt className="text-xs text-night/55">{term}</dt>
              <dd className="text-sm font-semibold break-words">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  )
}

const fields = [['current', 'Current password'], ['next', 'New password'], ['again', 'Repeat new password']]

function Password() {
  const [form, setForm] = useState({ current: '', next: '', again: '' })
  const [show, setShow] = useState(false)
  const [note, setNote] = useState('')
  const checks = [
    ['Current password entered', form.current.length > 0],
    ['At least 8 characters', form.next.length >= 8],
    ['New passwords match', form.again.length > 0 && form.again === form.next],
  ]
  const done = checks.filter(([, ok]) => ok).length
  const valid = done === checks.length

  const submit = (event) => {
    event.preventDefault()
    if (!valid) return
    setForm({ current: '', next: '', again: '' })
    setNote('This is a demo, so your password was not changed.')
  }

  return (
    <section aria-label="Change password" className={card}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={title}>Change password</h2>
        <button type="button" aria-pressed={show} onClick={() => setShow((s) => !s)} className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold text-night/60 hover:text-night ${ring}`}>
          {show ? <EyeOff size={15} aria-hidden /> : <Eye size={15} aria-hidden />} Show passwords
        </button>
      </div>
      <form onSubmit={submit}>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {fields.map(([key, label]) => (
            <label key={key} className="block text-xs text-night/55">
              {label}
              <input type={show ? 'text' : 'password'} autoComplete={key === 'current' ? 'current-password' : 'new-password'} value={form[key]} onChange={(e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setNote('') }} className="mt-1 h-11 w-full rounded-2xl border border-night/12 bg-night/3 px-4 text-base text-night outline-none focus:border-night focus:bg-white" />
            </label>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <ul aria-label="What’s needed" className="flex flex-wrap gap-2">
            {checks.map(([text, ok]) => (
              <li key={text} className={`inline-flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-xs ${ok ? 'bg-mint/25 text-night' : 'bg-night/5 text-night/55'}`}>
                <span aria-hidden className={`grid size-5 place-items-center rounded-full ${ok ? 'bg-night text-mint' : 'bg-white'}`}>{ok && <Check size={12} />}</span>
                {text}<span className="sr-only">{ok ? ', done' : ', not done'}</span>
              </li>
            ))}
          </ul>
          <Button type="submit" disabled={!valid} className="max-sm:w-full">Change password</Button>
        </div>
        <p role="status" className="text-sm text-night/60 not-empty:mt-3">{note}</p>
      </form>
    </section>
  )
}

export default function Profile() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-x-4 text-sm text-night/55">
        <p>{student.programme}, {student.semester}, {student.section}</p>
        <p>Your college record and sign-in.</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-12">
        <Identity />
        <div className="space-y-3 lg:col-span-8">
          <Details />
          <Password />
        </div>
      </div>
    </div>
  )
}
