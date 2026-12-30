import { ChevronRight, ClipboardPen, FileText, MessageCircle, Video, Wallet } from 'lucide-react'
import { useState } from 'react'
import CourseCover, { colours } from '../components/CourseCover'
import MyClasses from '../components/MyClasses'
import { Button, ring } from '../components/ui'
import { dueFor } from '../../../assignments/model'
import { useMyResults } from '../components/myResults'
import { courses, events, exams, fees, next, sgpa, student, today, week } from '../data'
import { useMyClasses } from '../services/learning'
import { useMyMessages } from '../components/myMessages'
import { listTime, preview } from '../../../messaging/model'
import NoticeBoard from '../components/NoticeBoard'
import { useMyAttendance } from '../components/myAttendance'
import { useMyAssignments } from '../components/myAssignments'

const course = (id) => courses.find((c) => c.id === id)
const daysLeft = (date) => Math.round((Date.parse(date) - Date.parse('2026-12-29')) / 86400000)
const inDays = (n) => (n === 1 ? 'Tomorrow' : `In ${n} days`)
/* the data uses a college-day clock, so 02:00 means 2 PM */
const hour = (t) => Number(t.split(':')[0])
const clock = (t) => `${hour(t)}:${t.split(':')[1]} ${hour(t) >= 8 && hour(t) < 12 ? 'AM' : 'PM'}`
const card = 'rounded-3xl border border-night/8 bg-white'

function Head({ title, href, link }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-display text-base font-bold tracking-tight">{title}</h2>
      {href && <a href={href} className={`text-xs text-night/55 hover:text-night ${ring}`}>{link}</a>}
    </div>
  )
}

/* a headline number that opens its own page */
function Figure({ href, name, value, note, warn, children }) {
  return (
    <a href={href} className={`${card} flex items-end justify-between gap-3 px-4 py-4 transition-colors lg:px-5-colors hover:border-night/30 ${ring}`}>
      <span className="min-w-0">
        <span className="block text-xs text-night/55">{name}</span>
        <span className="block font-display text-3xl leading-snug font-bold tracking-tight tabular-nums">{value}</span>
        <span className={`block truncate text-xs ${warn ? 'font-medium text-[color-mix(in_srgb,var(--color-rotation-2)_55%,black)]' : 'text-night/55'}`}>{note}</span>
      </span>
      {children}
    </a>
  )
}

export default function Home() {
  const [joined, setJoined] = useState(false)
  const art = ['tree', 'database', 'chip', 'globe', 'solids']
  const myClasses = useMyClasses().filter((c) => c.phase === 'active').map((c, i) => ({ id: c.cls.id, name: c.cls.subject, percent: c.progress.percent, art: art[i % art.length] }))
  const due = useMyAssignments().filter((r) => r.todo)
  const tomorrow = due.filter((r) => daysLeft(r.due.slice(0, 10)) === 1).length
  const { subjects, overall, low } = useMyAttendance()
  const marks = useMyResults()
  const scored = Math.round(marks.reduce((n, r) => n + r.got, 0) * 100) / 100
  const max = marks.reduce((n, r) => n + r.outOf, 0)
  const asked = useMyMessages().list.find((t) => t.unread)

  const [, nextId, room] = week[today].find(([time]) => time === next)
  const nextClass = course(nextId)

  const actions = [
    ...due.slice(0, 2).map(({ key, c, a, sid }) => ({ href: `/student/assignments?item=${key}`, icon: FileText, title: a.title, detail: `${c.subject}, ${a.max} marks`, when: daysLeft(dueFor(a, sid).slice(0, 10)) < 0 ? 'Late' : inDays(daysLeft(dueFor(a, sid).slice(0, 10))), urgent: daysLeft(dueFor(a, sid).slice(0, 10)) <= 1 })),
    { href: '/student/fees', icon: Wallet, title: `Pay ${fees.due.title.toLowerCase()}`, detail: `₹${fees.due.amount.toLocaleString('en-IN')}, by ${fees.due.by}`, when: 'In 2 days' },
    ...(asked ? [{ href: `/student/messages?to=${asked.key}`, icon: MessageCircle, title: `Reply to ${asked.name}`, detail: preview(asked.last), when: listTime(asked.last.at) }] : []),
  ]
  const dates = [
    ...exams.map((e) => ({ date: e.date, title: course(e.course).name, detail: e.title, exam: true })),
    ...events.filter(([, , kind]) => kind !== 'Exam').map(([date, title, kind]) => ({ date: `2027-01-${date.split(' ')[0].padStart(2, '0')}`, title, detail: kind })),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4)

  return (
    <div className="flex flex-col gap-5 lg:min-h-[calc(100svh-7.75rem)]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-display text-2xl font-bold tracking-tight">Good morning, {student.first}</h2>
        <p className="text-sm text-night/55">Tuesday 29 December, {student.semester}, {student.section}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        <Figure href="/student/attendance" name="Attendance" value={`${overall}%`} note={low.length ? `${low[0].code} below 75%` : 'All above 75%'} warn={low.length > 0}>
          <span aria-hidden className="flex h-12 items-end gap-1 max-sm:hidden">
            {subjects.map((c) => <span key={c.id} className={`w-1.5 rounded-full ${c.percent < 75 ? 'bg-rotation-2' : 'bg-mint-deep'}`} style={{ height: `${Math.max(8, (c.percent - 50) * 2)}%` }} />)}
          </span>
        </Figure>
        <Figure href="/student/results" name="Released marks" value={max ? `${Math.round((scored / max) * 100)}%` : '-'} note={`${scored} of ${max} so far`}>
          <svg aria-hidden viewBox="0 0 60 40" className="h-10 w-15 shrink-0 text-night max-sm:hidden" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points={sgpa.map(([, value], i) => `${3 + i * 18},${36 - (value - 7.8) * 38}`).join(' ')} />
          </svg>
        </Figure>
        <Figure href="/student/assignments" name="Tasks to submit" value={due.length} note={tomorrow ? `${tomorrow} due tomorrow` : due.length ? 'Check the deadlines' : 'All handed in'} warn={due.length > 0}>
          <FileText aria-hidden size={28} strokeWidth={1.5} className="shrink-0 text-night/25 max-sm:hidden" />
        </Figure>
        <Figure href="/student/exams" name="Next exam" value={`${daysLeft(exams[0].date)} days`} note={`${course(exams[0].course).code}, ${exams[0].when.split(',')[0]}`}>
          <ClipboardPen aria-hidden size={28} strokeWidth={1.5} className="shrink-0 text-night/25 max-sm:hidden" />
        </Figure>
      </div>

      <NoticeBoard />

      <MyClasses />

      <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
        <section aria-label="Today’s classes" className="relative isolate overflow-hidden rounded-3xl bg-night p-5 text-ink lg:p-6 lg:col-span-8">
          <div aria-hidden className="absolute -top-36 -left-16 -z-10 size-80 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.3),transparent)]" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-mint">Next class at {clock(next)}, {room.toLowerCase()}</p>
              <h2 className="font-display text-xl font-bold tracking-tight">{nextClass.name}: {nextClass.next}</h2>
              <p role="status" className="text-xs text-ink/65">{joined ? 'Live classes are not connected in this demo.' : `With ${nextClass.teacher}`}</p>
            </div>
            {room === 'Online' && <Button variant="mint" onClick={() => setJoined(true)}><Video size={16} aria-hidden /> Join class</Button>}
          </div>
          <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {week[today].map(([time, id, place]) => {
              const c = course(id)
              const isNext = time === next
              return (
                <li key={time} className={`min-w-0 rounded-2xl px-4 py-3 ${isNext ? 'bg-mint text-night' : 'bg-white/8'}`}>
                  <span aria-hidden className="mb-2 block h-1 w-7 rounded-full" style={{ background: isNext ? 'var(--color-night)' : colours[c.art][0] }} />
                  <p className="text-[11px] tabular-nums opacity-65">{clock(time)}{isNext ? ', next' : ', done'}</p>
                  <p className="truncate font-display text-sm font-bold">{c.name}</p>
                  <p className="truncate text-[11px] opacity-65">{place}</p>
                </li>
              )
            })}
          </ol>
        </section>

        <section aria-label="Needs your action" className={`${card} flex flex-col p-5 lg:col-span-4 lg:row-span-2 lg:p-6`}>
          <Head title="Needs your action" />
          <ul className="mt-4 flex flex-1 flex-col gap-3">
            {actions.map(({ href, icon: Icon, title, detail, when, urgent }) => (
              <li key={title} className="flex flex-1">
                <a href={href} className={`flex w-full items-center gap-4 rounded-2xl px-4 py-3 transition-colors ${urgent ? 'bg-rotation-2/15 hover:bg-rotation-2/25' : 'bg-night/4 hover:bg-night/8'} ${ring}`}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white"><Icon size={17} aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{title}</span>
                    <span className="block truncate text-xs text-night/55">{detail}</span>
                    <span className={`block text-[11px] font-semibold ${urgent ? 'text-[color-mix(in_srgb,var(--color-rotation-2)_55%,black)]' : 'text-night/45'}`}>{when}</span>
                  </span>
                  <ChevronRight size={15} aria-hidden className="shrink-0 text-night/35" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Class progress" className={`${card} flex flex-col p-5 lg:col-span-4 lg:p-6`}>
          <Head title="Class progress" href="/student/courses" link="All classes" />
          <ul className="mt-4 flex flex-1 flex-col justify-between gap-3">
            {myClasses.map((c) => (
              <li key={c.id}>
                <a href={`/student/courses?class=${c.id}`} className={`flex items-center gap-2.5 ${ring}`}>
                  <CourseCover name={c.art} className="size-8 rounded-lg!" />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2 text-xs"><span className="truncate font-medium">{c.name}</span><span className="text-night/55 tabular-nums">{c.percent}%</span></span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-night/8"><span className="block h-full rounded-full" style={{ width: `${c.percent}%`, background: colours[c.art][0] }} /></span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Coming up" className={`${card} flex flex-col p-5 lg:col-span-4 lg:p-6`}>
          <Head title="Coming up" href="/student/exams" link="Exam schedule" />
          <ul className="mt-4 flex flex-1 flex-col justify-between gap-3">
            {dates.map(({ date, title, detail, exam }) => (
              <li key={date + title} className="flex items-center gap-3">
                <span className={`grid w-11 shrink-0 justify-items-center rounded-xl py-1.5 leading-none ${exam ? 'bg-night text-ink' : 'bg-night/6'}`}>
                  <span className="font-display text-sm font-bold">{Number(date.slice(8))}</span>
                  <span className="text-[10px] opacity-65">Jan</span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium">{title}</span>
                  <span className="block truncate text-[11px] text-night/55">{detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
