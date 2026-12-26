import { ArrowRight, Video } from 'lucide-react'
import { useState } from 'react'
import CourseArt from '../components/CourseArt'
import { Button, Card, Heading, Progress, ring, tones } from '../components/ui'
import { assignments, courses, enrolled, events, overall, percent, student, week } from '../data'

const course = (id) => courses.find((c) => c.id === id)

export default function Home() {
  const [joined, setJoined] = useState(false)
  const due = assignments.filter((a) => a.status === 'due')
  const low = enrolled.find((c) => c.attended / c.held < 0.75)

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-6">
        <section className="relative overflow-hidden rounded-[28px] bg-night p-6 text-ink sm:p-7">
          <div aria-hidden className="absolute -top-24 -right-16 size-72 rounded-full bg-mint/20 blur-3xl" />
          <div className="relative flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-ink/60">Hello {student.first}, your next class</p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">Balanced trees</h2>
              <p className="mt-1.5 text-sm text-ink/70">Data Structures with Dr. Meera Iyer<br />02:00 PM, online</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button variant="mint" onClick={() => setJoined(true)}><Video size={16} aria-hidden /> Join class</Button>
                <a href="/student/timetable" className="text-sm text-ink/70 underline-offset-4 hover:text-ink hover:underline">Full timetable</a>
              </div>
              <p role="status" className="text-sm text-ink/60 not-empty:mt-3">{joined && 'Live classes are not connected in this demo.'}</p>
            </div>
            <CourseArt name="tree" className="size-40 shrink-0 max-sm:hidden" />
          </div>
        </section>

        <div>
          <Heading href="/student/courses">Continue learning</Heading>
          <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
            {enrolled.slice(0, 3).map((c) => (
              <a key={c.id} href="/student/courses" className={`w-48 shrink-0 snap-start rounded-3xl p-4 sm:w-auto ${tones[c.tone]} ${ring}`}>
                <CourseArt name={c.art} className="size-20" />
                <p className="mt-3 font-display font-semibold tracking-tight">{c.name}</p>
                <p className="mb-3 text-sm text-night/60">{c.done} of {c.total} modules</p>
                <Progress value={percent(c)} label={`${c.name} progress`} />
              </a>
            ))}
          </div>
        </div>

        <Card>
          <Heading href="/student/assignments">Due soon</Heading>
          <ul className="divide-y divide-night/8">
            {due.map((a) => (
              <li key={a.id}>
                <a href="/student/assignments" className={`flex items-center gap-3 py-3 ${ring}`}>
                  <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tones[course(a.course).tone]}`}><CourseArt name={course(a.course).art} className="size-8" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{a.title}</span>
                    <span className="block text-sm text-night/55">{a.due}</span>
                  </span>
                  <ArrowRight size={16} aria-hidden className="text-night/40" />
                </a>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="space-y-5">
        <Card>
          <Heading href="/student/attendance" link="Details">Attendance</Heading>
          <p className="font-display text-4xl font-semibold tracking-tight">{overall}%</p>
          <p className="mt-1 mb-3 text-sm text-night/55">This semester. 75% is needed to sit exams.</p>
          <Progress value={overall} label="Overall attendance" bar="bg-mint-deep" />
          {low && <p className="mt-4 rounded-2xl bg-rotation-2/15 p-3 text-sm">{low.name} is at {Math.round((low.attended / low.held) * 100)}%. Attend the next classes to recover.</p>}
        </Card>

        <Card>
          <Heading href="/student/timetable">Today</Heading>
          <ol className="space-y-3">
            {week.Thu.map(([time, id, room]) => (
              <li key={time} className="flex gap-3 text-sm">
                <span className="w-11 shrink-0 text-night/50 tabular-nums">{time}</span>
                <span className={`w-1 shrink-0 rounded-full ${tones[course(id).tone]}`} />
                <span><span className="block font-medium">{course(id).name}</span><span className="text-night/55">{room}</span></span>
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <Heading>Coming up</Heading>
          <ul className="space-y-3">
            {events.slice(0, 3).map(([date, title]) => (
              <li key={title} className="flex gap-3 text-sm"><span className="w-11 shrink-0 font-semibold">{date}</span><span className="text-night/70">{title}</span></li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
