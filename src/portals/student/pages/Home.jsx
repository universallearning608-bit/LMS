import { ArrowRight, Check, FileText, MessageCircle, Video, Wallet } from 'lucide-react'
import { useState } from 'react'
import CourseCover, { colours } from '../components/CourseCover'
import MyClasses from '../components/MyClasses'
import { Button, ring } from '../components/ui'
import { dueFor } from '../../../assignments/model'
import { useMyResults } from '../components/myResults'
import { courses, events, exams, fees, next, student, today, week } from '../data'
import { useMyMessages } from '../components/myMessages'
import { listTime, preview } from '../../../messaging/model'
import NoticeBoard from '../components/NoticeBoard'
import { useMyAttendance } from '../components/myAttendance'
import { useMyAssignments } from '../components/myAssignments'

const course = (id) => courses.find((c) => c.id === id)
const daysLeft = (date) => Math.round((Date.parse(date) - Date.parse('2026-12-29')) / 86400000)
const inDays = (n) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`)
/* the data uses a college-day clock, so 02:00 means 2 PM */
const hour = (t) => Number(t.split(':')[0])
const clock = (t) => `${hour(t)}:${t.split(':')[1]} ${hour(t) >= 8 && hour(t) < 12 ? 'AM' : 'PM'}`
const card = 'rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5'

function Head({ title, href, link }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-display text-base font-bold tracking-tight">{title}</h2>
      {href && <a href={href} className={`text-xs text-night/55 hover:text-night ${ring}`}>{link}</a>}
    </div>
  )
}

/* entrance and hover used across the dashboard */
const rise = 'transition-[opacity,translate] duration-500 ease-out starting:translate-y-3 starting:opacity-0 motion-reduce:transition-none'
/* a pale wash of one of the theme's colours */
const soft = (n, share) => `color-mix(in srgb, var(--color-rotation-${n}) ${share}%, white)`
const lift = 'transition-[translate,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:border-night/20 hover:shadow-xl hover:shadow-night/8 motion-reduce:transform-none'

/* a headline number that opens its own page, each with its own small picture */
function Figure({ href, name, value, note, warn, children }) {
  return (
    <a href={href} className={`${card} ${lift} flex items-center justify-between gap-3 px-5 py-4 ${ring}`}>
      <span className="min-w-0">
        <span className="block text-xs font-medium text-night/55">{name}</span>
        <span className="block font-display text-3xl leading-snug font-bold tracking-tight tabular-nums">{value}</span>
        <span className={`block truncate text-xs ${warn ? 'font-medium text-[color-mix(in_srgb,var(--color-rotation-2)_55%,black)]' : 'text-night/55'}`}>{note}</span>
      </span>
      <span aria-hidden className="shrink-0 max-sm:hidden">{children}</span>
    </a>
  )
}

function Ring({ percent, tone }) {
  return (
    <svg viewBox="0 0 36 36" className="size-16 -rotate-90">
      <circle cx="18" cy="18" r="15" fill="none" strokeWidth="4" className="stroke-night/8" />
      <circle cx="18" cy="18" r="15" fill="none" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray={`${percent} 100`} className={tone} />
    </svg>
  )
}

export default function Home() {
  const [joined, setJoined] = useState(false)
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
  const [focus, ...others] = actions
  const doneToday = week[today].findIndex(([time]) => time === next)
  const dueToday = actions.filter((a) => a.when === 'Today').length
  const examDay = new Date(`${exams[0].date}T12:00`)
  const dates = [
    ...exams.map((e) => ({ date: e.date, title: course(e.course).name, detail: e.title, exam: true })),
    ...events.filter(([, , kind]) => kind !== 'Exam').map(([date, title, kind]) => ({ date: `2027-01-${date.split(' ')[0].padStart(2, '0')}`, title, detail: kind })),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4)

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Welcome" className={`${rise} relative isolate grid overflow-hidden rounded-2xl border border-night/8 shadow-sm shadow-night/5 lg:grid-cols-[minmax(0,1fr)_26rem]`} style={{ background: `linear-gradient(115deg, ${soft(4, 24)}, ${soft(3, 14)} 52%, ${soft(2, 24)})` }}>
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(color-mix(in_srgb,var(--color-night)_14%,transparent)_1px,transparent_1px)] [mask-image:linear-gradient(to_right,transparent,black,transparent)] bg-[size:18px_18px]" />
        <div className="flex flex-col justify-center p-6 lg:p-8">
          <p className="text-xs font-semibold text-night/55">Tuesday 29 December, {student.semester}, {student.section}</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Good morning, {student.first}</h2>
          <p className="mt-2 max-w-md text-sm text-night/70">{doneToday} of {week[today].length} classes are behind you today. {dueToday ? `${dueToday} thing${dueToday === 1 ? ' is' : 's are'} due today.` : 'Nothing is due today.'}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href="/student/assignments" className={`flex h-11 items-center rounded-lg bg-night px-5 text-sm font-semibold text-ink transition-[translate] duration-200 hover:-translate-y-0.5 motion-reduce:transform-none ${ring}`}>See due work</a>
            <a href="/student/timetable" className={`flex h-11 items-center rounded-lg border border-night/15 bg-white/70 px-5 text-sm font-semibold hover:border-night/40 hover:bg-white ${ring}`}>Full timetable</a>
          </div>
        </div>

        <div className="p-4 lg:pl-0">
          <div className="flex h-full flex-col rounded-xl bg-white p-4 shadow-lg shadow-night/8">
            <div className="flex items-center gap-4">
              <CourseCover name={nextClass.art} className="size-20 shrink-0 rounded-xl!" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-night/50">Next class</p>
                <p className="font-display text-2xl leading-tight font-bold tabular-nums">{clock(next)}</p>
                <p className="truncate text-sm font-semibold">{nextClass.name}</p>
              </div>
            </div>
            <p role="status" className="mt-3 flex-1 text-xs text-night/55">{joined ? 'Live classes are not connected in this demo.' : `${nextClass.next}. ${room}, with ${nextClass.teacher}.`}</p>
            {room === 'Online' && <Button className="mt-3 h-10 w-full !rounded-lg" onClick={() => setJoined(true)}><Video size={15} aria-hidden /> Join class</Button>}
          </div>
        </div>
      </section>

      <div className={`${rise} grid grid-cols-2 gap-3 delay-75 lg:grid-cols-4 lg:gap-5`}>
        <Figure href="/student/attendance" name="Attendance" value={`${overall}%`} note={low.length ? `${low[0].code} is low` : 'All above 75%'} warn={low.length > 0}>
          <span className="flex h-14 items-end gap-1">
            {subjects.map((c) => <span key={c.id} className={`w-1.5 rounded-full ${c.percent < 75 ? 'bg-rotation-2' : 'bg-mint-deep'}`} style={{ height: `${Math.max(8, (c.percent - 50) * 2)}%` }} />)}
          </span>
        </Figure>
        <Figure href="/student/results" name="Released marks" value={max ? `${Math.round((scored / max) * 100)}%` : '-'} note={`${scored} of ${max} so far`}>
          <Ring percent={max ? (scored / max) * 100 : 0} tone="stroke-rotation-4" />
        </Figure>
        <Figure href="/student/assignments" name="Tasks to submit" value={due.length} note={dueToday ? 'One is due today' : tomorrow ? `${tomorrow} due tomorrow` : due.length ? 'Check the deadlines' : 'All handed in'} warn={due.length > 0}>
          <span className="grid size-14 place-items-center rounded-xl bg-night text-mint"><FileText size={24} strokeWidth={1.6} /></span>
        </Figure>
        <Figure href="/student/exams" name="Next exam" value={`${daysLeft(exams[0].date)} days`} note={course(exams[0].course).name}>
          <span className="block w-14 overflow-hidden rounded-xl border border-night/10 text-center">
            <span className="block bg-night py-0.5 text-[10px] font-semibold text-ink">{examDay.toLocaleDateString('en-GB', { month: 'short' })}</span>
            <span className="block py-1 font-display text-xl font-bold">{examDay.getDate()}</span>
          </span>
        </Figure>
      </div>

      <div className={`${rise} grid items-start gap-5 delay-150 lg:grid-cols-12`}>
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
          <section aria-label="Today’s classes" className={`${card} p-5`}>
            <Head title="Today’s schedule" href="/student/timetable" link="Week view" />
            <ol className="mt-5 grid grid-cols-4">
              {week[today].map(([time, id, place], i) => {
                const c = course(id)
                const isNext = i === doneToday
                const past = i < doneToday
                return (
                  <li key={time} className="relative min-w-0 pr-3">
                    {i < week[today].length - 1 && <span aria-hidden className={`absolute top-[9px] right-0 left-5 h-0.5 ${past ? 'bg-night' : 'bg-night/10'}`} />}
                    <span aria-hidden className={`relative grid size-5 place-items-center rounded-full border-2 ${past ? 'border-night bg-night text-ink' : isNext ? 'border-night bg-white ring-4 ring-mint' : 'border-night/15 bg-white'}`}>
                      {past && <Check size={11} strokeWidth={3} />}
                    </span>
                    <p className={`mt-3 text-xs tabular-nums ${isNext ? 'font-bold' : 'text-night/50'}`}>{clock(time)}{isNext && ', next'}</p>
                    <p className={`mt-0.5 line-clamp-2 font-display text-sm leading-5 font-bold ${past ? 'text-night/50' : ''}`}>{c.name}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-night/50"><span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: colours[c.art][0] }} />{place}</p>
                  </li>
                )
              })}
            </ol>
          </section>

          <MyClasses />
        </div>

        <div className="flex min-w-0 flex-col gap-5 lg:col-span-4">
          <section aria-label="Needs your action" className={`${card} p-5`}>
            <Head title="Needs your action" />
            <a href={focus.href} className={`relative isolate mt-3 block overflow-hidden rounded-xl bg-night p-4 text-ink transition-[translate] duration-200 hover:-translate-y-0.5 motion-reduce:transform-none ${ring}`}>
              <span aria-hidden className="absolute -top-20 -right-12 -z-10 size-48 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-rotation-3)_28%,transparent),transparent)]" />
              <span className="flex items-center gap-2 text-[11px] font-semibold text-mint"><focus.icon size={13} aria-hidden />{focus.when === 'Today' ? 'Due today' : focus.when}</span>
              <span className="mt-1.5 block font-display text-lg leading-6 font-bold">{focus.title}</span>
              <span className="mt-0.5 block text-xs text-ink/60">{focus.detail}</span>
              <span className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-mint px-3.5 text-xs font-bold text-night">Open now <ArrowRight size={13} aria-hidden /></span>
            </a>
            <ul className="mt-1 divide-y divide-night/8">
              {others.map(({ href, icon: Icon, title, detail, when }) => (
                <li key={title}>
                  <a href={href} className={`group flex items-center gap-3 py-3 ${ring}`}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-night/10 transition-colors group-hover:border-night group-hover:bg-night group-hover:text-mint"><Icon size={16} aria-hidden /></span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm leading-5 font-semibold">{title}</span>
                      <span className="block truncate text-xs text-night/50">{detail}</span>
                    </span>
                    <span className="shrink-0 text-[11px] font-semibold text-night/45">{when}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <NoticeBoard />

          <section aria-label="Coming up" className={`${card} p-5`}>
            <Head title="Coming up" href="/student/exams" link="All exams" />
            <ul className="mt-3 space-y-3">
              {dates.map(({ date, title, detail, exam }) => (
                <li key={date + title} className="flex items-center gap-3">
                  <span className={`grid w-11 shrink-0 justify-items-center rounded-lg py-1.5 leading-none ${exam ? 'bg-night text-ink' : 'border border-night/10'}`}>
                    <span className="font-display text-sm font-bold">{Number(date.slice(8))}</span>
                    <span className="text-[10px] opacity-65">Jan</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{title}</span>
                    <span className="block truncate text-xs text-night/50">{detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
