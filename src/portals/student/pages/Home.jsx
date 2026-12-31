import { ArrowRight, ArrowUpRight, CalendarCheck, Check, ClipboardList, FileText, GraduationCap, MapPin, MessageCircle, Timer, Video, Wallet } from 'lucide-react'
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
const card = 'rounded-3xl border border-night/6 bg-white shadow-[0_1px_2px_rgb(21_22_26/0.04),0_12px_32px_-16px_rgb(21_22_26/0.12)]'

function Head({ title, hint, href, link }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
        {hint && <p className="text-xs text-night/50">{hint}</p>}
      </div>
      {href && <a href={href} className={`flex shrink-0 items-center gap-1 text-xs font-semibold text-night/55 hover:text-night ${ring}`}>{link} <ArrowRight size={13} aria-hidden /></a>}
    </div>
  )
}

/* entrance and hover used across the dashboard */
const rise = 'transition-[opacity,translate] duration-500 ease-out starting:translate-y-3 starting:opacity-0 motion-reduce:transition-none'
const lift = 'transition-[translate,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-night/15 hover:shadow-[0_20px_40px_-20px_rgb(21_22_26/0.22)] motion-reduce:transform-none'
/* a pale wash of one of the theme's colours, and a soft light of it for dark surfaces */
const soft = (colour, share) => `color-mix(in srgb, var(--color-${colour}) ${share}%, white)`
const glow = (colour, share) => ({ background: `radial-gradient(closest-side, color-mix(in srgb, var(--color-${colour}) ${share}%, transparent), transparent)` })

/* a headline number that opens its own page, each with its own colour and small picture */
function Figure({ href, name, icon: Icon, colour, value, note, warn, children }) {
  return (
    <a href={href} className={`${card} ${lift} group flex flex-col p-4 sm:p-5 ${ring}`}>
      <span className="flex items-center gap-2.5">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: soft(colour, 24) }}><Icon size={17} /></span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-night/65">{name}</span>
        <ArrowUpRight size={16} aria-hidden className="shrink-0 text-night/25 transition-colors group-hover:text-night" />
      </span>
      <span className="mt-4 flex items-end justify-between gap-3">
        <span className="min-w-0">
          <span className="block font-display text-3xl leading-none font-bold tracking-tight tabular-nums sm:text-4xl">{value}</span>
          <span className={`mt-2 block truncate text-xs ${warn ? 'font-semibold text-[color-mix(in_srgb,var(--color-rotation-2)_55%,black)]' : 'text-night/50'}`}>{note}</span>
        </span>
        <span aria-hidden className="shrink-0 max-sm:hidden">{children}</span>
      </span>
    </a>
  )
}

function Ring({ percent, tone }) {
  return (
    <svg viewBox="0 0 36 36" className="size-12 -rotate-90">
      <circle cx="18" cy="18" r="15" fill="none" strokeWidth="4.5" className="stroke-night/8" />
      <circle cx="18" cy="18" r="15" fill="none" strokeWidth="4.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${percent} 100`} className={tone} />
    </svg>
  )
}

/* the week at a glance, in the middle of the welcome banner, ruled like a printed college timetable */
function ThisWeek() {
  const days = Object.entries(week)
  const now = days.findIndex(([day]) => day === today)
  /* the college day starts at 8, so 02:00 sorts as 2 PM */
  const order = (t) => (hour(t) < 8 ? hour(t) + 12 : hour(t)) * 60 + Number(t.split(':')[1])
  const times = [...new Set(days.flatMap(([, list]) => list.map(([t]) => t)))].sort((a, b) => order(a) - order(b))
  const short = { dsa: 'DS', dbms: 'DBMS', os: 'OS', cn: 'CN', dm: 'DM' }
  const place = (room) => (/lab/i.test(room) ? 'Lab' : room.replace('Room ', 'R-'))
  /* each subject glows in its own colour: a faint fill, with lettering light enough to read on the dark banner */
  const shade = (id) => {
    const [bright] = colours[course(id).art]
    return { background: `linear-gradient(160deg, color-mix(in srgb, ${bright} 30%, transparent), color-mix(in srgb, ${bright} 12%, transparent))`, color: `color-mix(in srgb, ${bright} 40%, white)` }
  }
  const columns = 'grid grid-cols-[2.25rem_repeat(5,minmax(0,1fr))] gap-1.5'

  return (
    <a href="/student/timetable" aria-label="This week’s classes, open the timetable" className={`group my-5 mr-5 hidden min-w-0 flex-col self-stretch rounded-3xl border border-white/10 bg-white/[0.04] p-4 transition-colors hover:border-white/20 min-[1100px]:flex ${ring} focus-visible:outline-white`}>
      <span className="flex items-center justify-between gap-2">
        <span className="font-display text-base font-bold">This week</span>
        <ArrowUpRight size={16} aria-hidden className="text-ink/35 transition-colors group-hover:text-mint" />
      </span>

      <span className={`${columns} mt-3`}>
        <span />
        {days.map(([day], d) => (
          <span key={day} className="flex flex-col items-center gap-1">
            <span className={`text-[10px] font-semibold tracking-[0.14em] uppercase ${d === now ? 'text-mint' : 'text-ink/40'}`}>{day}</span>
            <span aria-hidden className={`h-0.5 w-5 rounded-full ${d === now ? 'bg-mint' : 'bg-transparent'}`} />
          </span>
        ))}
      </span>

      <span className="mt-1.5 flex flex-1 flex-col gap-1.5">
        {times.map((time) => [
          /* the lunch break sits before the afternoon's first class */
          hour(time) < 8 && (
            <span key="lunch" className="flex items-center gap-2 text-[9px] font-medium tracking-[0.2em] text-ink/30 uppercase">
              <span className="h-px flex-1 bg-white/8" />Lunch<span className="h-px flex-1 bg-white/8" />
            </span>
          ),
          <span key={time} className={`${columns} flex-1`}>
            <span className="flex items-center text-[10px] font-medium text-ink/40 tabular-nums">{clock(time).replace(/ [AP]M/, '')}</span>
            {days.map(([day, list], d) => {
              const slot = list.find(([t]) => t === time)
              if (!slot) return <span key={day} className="min-h-11 rounded-xl border border-dashed border-white/10" />
              const [, id, room] = slot
              const up = d === now && time === next
              return (
                <span key={day} title={`${clock(time)}, ${course(id).name}, ${room}`} style={up ? undefined : shade(id)} className={`flex min-h-11 min-w-0 flex-col items-center justify-center rounded-xl px-0.5 ${up ? 'bg-mint text-night shadow-[0_8px_20px_-6px_color-mix(in_srgb,var(--color-mint)_60%,transparent)]' : d < now ? 'opacity-40' : ''}`}>
                  <span className="max-w-full truncate text-[11px] leading-4 font-bold">{short[id] ?? id.toUpperCase()}</span>
                  <span className="max-w-full truncate text-[9px] leading-3 opacity-65">{place(room)}</span>
                </span>
              )
            })}
          </span>,
        ])}
      </span>
    </a>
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
    <div className="flex flex-col gap-5 lg:gap-6">
      <section aria-label="Welcome" className={`${rise} relative isolate grid overflow-hidden rounded-[2rem] bg-night text-ink shadow-[0_24px_48px_-24px_rgb(21_22_26/0.45)] lg:grid-cols-[minmax(0,1fr)_24rem] min-[1100px]:!grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_22rem]`}>
        <span aria-hidden className="absolute -top-48 -left-24 -z-10 size-[34rem] rounded-full" style={glow('rotation-4', 34)} />
        <span aria-hidden className="absolute -bottom-64 left-1/3 -z-10 size-[36rem] rounded-full" style={glow('mint', 24)} />
        <span aria-hidden className="absolute -top-40 -right-20 -z-10 size-[30rem] rounded-full" style={glow('rotation-3', 28)} />
        <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.05)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)] bg-[size:40px_40px]" />

        <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
          <p className="w-fit rounded-full border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-ink/75">Tuesday 29 December · {student.semester} · {student.section}</p>
          <h2 className="mt-5 font-display text-4xl leading-tight font-bold tracking-tight 2xl:text-5xl">Good morning, {student.first}</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/65 sm:text-base">{dueToday ? `${dueToday} thing${dueToday === 1 ? ' is' : 's are'} due today. Take them one at a time.` : 'Nothing is due today. A good day to stay a step ahead.'}</p>

          <div className="mt-6 max-w-sm">
            <p className="flex justify-between text-xs text-ink/60"><span>Today’s classes</span><span className="font-semibold text-ink tabular-nums">{doneToday} of {week[today].length} done</span></p>
            <span aria-hidden className="mt-2 flex gap-1.5">
              {week[today].map(([time], i) => <span key={time} className={`h-1.5 flex-1 rounded-full ${i < doneToday ? 'bg-mint' : i === doneToday ? 'bg-mint/35' : 'bg-white/12'}`} />)}
            </span>
          </div>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <a href="/student/assignments" className={`flex h-11 items-center gap-2 rounded-full bg-mint px-5 text-sm font-bold text-night transition-[translate] duration-200 hover:-translate-y-0.5 motion-reduce:transform-none ${ring} focus-visible:outline-white`}>See due work <ArrowRight size={15} aria-hidden /></a>
            <a href="/student/timetable" className={`flex h-11 items-center rounded-full border border-white/18 px-5 text-sm font-semibold hover:border-white/45 hover:bg-white/6 ${ring} focus-visible:outline-white`}>Full timetable</a>
          </div>
        </div>

        <ThisWeek />

        <div className="p-4 sm:p-5 lg:pl-0">
          <div className="flex h-full flex-col overflow-hidden rounded-3xl bg-white text-night">
            <div className="relative h-28">
              <CourseCover name={nextClass.art} className="h-full w-full !justify-items-end !rounded-none pr-4 [&>svg]:!w-44 [&>svg]:opacity-60" />
              <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-bold">Next class</span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="font-display text-3xl leading-none font-bold tabular-nums">{clock(next)}</p>
              <p className="mt-2 font-display text-lg font-bold">{nextClass.name}</p>
              <p role="status" className="mt-1 flex-1 text-xs leading-relaxed text-night/55">{joined ? 'Live classes are not connected in this demo.' : `${nextClass.next}. ${room}, with ${nextClass.teacher}.`}</p>
              {room === 'Online' && <Button className="mt-4 h-11 w-full" onClick={() => setJoined(true)}><Video size={15} aria-hidden /> Join class</Button>}
            </div>
          </div>
        </div>
      </section>

      <div className={`${rise} grid grid-cols-2 gap-3 delay-75 lg:grid-cols-4 lg:gap-6`}>
        <Figure href="/student/attendance" name="Attendance" icon={CalendarCheck} colour="mint" value={`${overall}%`} note={low.length ? `${low[0].code} is low` : 'All above 75%'} warn={low.length > 0}>
          <span className="flex h-12 items-end gap-1">
            {subjects.map((c) => <span key={c.id} className={`w-1.5 rounded-full ${c.percent < 75 ? 'bg-rotation-2' : 'bg-mint-deep'}`} style={{ height: `${Math.max(8, (c.percent - 50) * 2)}%` }} />)}
          </span>
        </Figure>
        <Figure href="/student/results" name="Released marks" icon={GraduationCap} colour="rotation-4" value={max ? `${Math.round((scored / max) * 100)}%` : '-'} note={`${scored} of ${max} so far`}>
          <Ring percent={max ? (scored / max) * 100 : 0} tone="stroke-rotation-4" />
        </Figure>
        <Figure href="/student/assignments" name="Tasks to submit" icon={ClipboardList} colour="rotation-3" value={due.length} note={dueToday ? 'One is due today' : tomorrow ? `${tomorrow} due tomorrow` : due.length ? 'Check the deadlines' : 'All handed in'} warn={due.length > 0}>
          {!due.length && <span className="grid size-12 place-items-center rounded-full bg-mint/30"><Check size={22} strokeWidth={2.4} /></span>}
        </Figure>
        <Figure href="/student/exams" name="Next exam" icon={Timer} colour="rotation-1" value={`${daysLeft(exams[0].date)} days`} note={course(exams[0].course).name}>
          <span className="block w-12 overflow-hidden rounded-xl border border-night/10 text-center">
            <span className="block bg-night py-0.5 text-[10px] font-semibold text-ink">{examDay.toLocaleDateString('en-GB', { month: 'short' })}</span>
            <span className="block py-0.5 font-display text-lg font-bold">{examDay.getDate()}</span>
          </span>
        </Figure>
      </div>

      <div className={`${rise} grid gap-5 delay-150 lg:grid-cols-12 lg:gap-6`}>
          <section aria-label="Today’s classes" className={`${card} flex min-w-0 flex-col p-5 sm:p-6 lg:col-span-8`}>
            <Head title="Today’s schedule" hint={`${week[today].length} classes`} href="/student/timetable" link="Week view" />
            <ol className="mt-4 grid flex-1 auto-rows-fr gap-3">
              {week[today].map(([time, id, place], i) => {
                const c = course(id)
                const isNext = i === doneToday
                const past = i < doneToday
                return (
                  <li key={time} className={`flex min-w-0 items-center gap-3 rounded-2xl border px-3 py-3 sm:gap-4 sm:px-4 ${isNext ? 'border-night bg-night text-ink' : 'border-night/8'}`}>
                    <span className="w-16 shrink-0 text-xs font-bold tabular-nums sm:w-20 sm:text-sm">{clock(time)}</span>
                    <span aria-hidden className="w-1 shrink-0 self-stretch rounded-full" style={{ background: colours[c.art][0] }} />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate font-display text-sm font-bold sm:text-base ${past ? 'text-night/60' : ''}`}>{c.name}</span>
                      <span className={`mt-0.5 flex items-center gap-1 truncate text-xs ${isNext ? 'text-ink/60' : 'text-night/45'}`}><MapPin size={12} aria-hidden className="shrink-0" /> <span className="truncate">{place} · {c.teacher}</span></span>
                    </span>
                    {isNext && <span className="shrink-0 rounded-full bg-mint px-2.5 py-1 text-[11px] font-bold text-night">Up next</span>}
                    {past && <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-night/40"><Check size={12} strokeWidth={3} aria-hidden /> Done</span>}
                  </li>
                )
              })}
            </ol>
          </section>

          <section aria-label="Needs your action" className={`${card} flex min-w-0 flex-col p-5 lg:col-span-4`}>
            <Head title="Needs your action" />
            <a href={focus.href} className={`mt-3 flex flex-1 flex-col justify-between rounded-2xl border border-mint-deep/25 p-4 transition-[translate] duration-200 hover:-translate-y-0.5 motion-reduce:transform-none ${ring}`} style={{ background: `linear-gradient(135deg, ${soft('mint', 28)}, ${soft('rotation-3', 14)})` }}>
              <span className="flex items-center justify-between gap-2">
                <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-night text-mint"><focus.icon size={17} /></span>
                <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold">{focus.when === 'Today' ? 'Due today' : focus.when}</span>
              </span>
              <span className="mt-3 block font-display text-lg leading-6 font-bold">{focus.title}</span>
              <span className="mt-0.5 block text-xs text-night/60">{focus.detail}</span>
              <span className="mt-4 inline-flex h-9 w-fit items-center gap-1.5 rounded-full bg-night px-4 text-xs font-bold text-ink">Open now <ArrowRight size={13} aria-hidden /></span>
            </a>
            <ul className="mt-1 divide-y divide-night/6">
              {others.map(({ href, icon: Icon, title, detail, when }) => (
                <li key={title}>
                  <a href={href} className={`group flex items-center gap-3 py-3 ${ring}`}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-night/4 transition-colors group-hover:bg-night group-hover:text-mint"><Icon size={16} aria-hidden /></span>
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
      </div>

      <MyClasses />

      <div className="grid gap-5 lg:grid-cols-2 lg:gap-6 [&>*]:min-w-0 [&>*:only-child]:col-span-full">
        <NoticeBoard />

        <section aria-label="Coming up" className={`${card} flex flex-col p-5`}>
          <Head title="Coming up" href="/student/exams" link="All exams" />
          <ol className="mt-3 grid flex-1 auto-rows-fr gap-2">
            {dates.map(({ date, title, detail, exam }) => (
              <li key={date + title} className="flex min-w-0 items-center gap-3 rounded-2xl border border-night/8 px-3 py-2">
                <span className={`grid size-11 shrink-0 place-content-center justify-items-center rounded-xl leading-none ${exam ? 'bg-night text-ink' : 'bg-night/4'}`}>
                  <span className="font-display text-base font-bold">{Number(date.slice(8))}</span>
                  <span className="mt-0.5 text-[10px] font-medium opacity-60">Jan</span>
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-sm leading-5 font-semibold">{title}</span>
                  <span className="block truncate text-xs text-night/50">{detail}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
