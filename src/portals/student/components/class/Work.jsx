/* This class's quizzes, lessons taught and attendance. Each opens in its own page, so nothing is kept
   in two places. Assignments are in their own section of the menu. */
import { niceWhen, nowLocal } from '../../../teacher/lib/grades'
import { diary } from '../../../../teaching/model'
import { Card, Heading, ring } from '../ui'

const link = `font-medium underline underline-offset-4 ${ring}`
const note = 'text-sm text-night/55'

export default function Work({ entry, marked }) {
  const { cls, attendance } = entry
  const closed = cls.status === 'archived'
  const quizzes = cls.exams.filter((e) => e.published && !(e.publishAt > nowLocal()))
  const taught = diary(cls).filter((e) => e.published).length
  const item = (key, title, sub, href) => <li key={key} className="py-2">{closed ? <span className="font-medium">{title}</span> : <a className={link} href={href}>{title}</a>}{marked.includes(key) && <span className="ml-2 rounded-full bg-rotation-2 px-2 py-0.5 text-[11px] font-bold text-night">New</span>}<span className="block text-night/55">{sub}</span></li>

  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      <Card>
        <Heading>Quizzes and exams</Heading>
        <ul className="divide-y divide-night/8 text-sm">{quizzes.map((e) => item(e.id, e.title, `Opens ${niceWhen(e.start)}`, `/student/exams?item=${e.id}`))}</ul>
        {!quizzes.length && <p className={note}>No quizzes or exams published.</p>}
      </Card>
      <Card>
        <Heading>Attendance</Heading>
        <p className="text-sm">{attendance == null ? 'No attendance recorded yet.' : `${attendance}% attendance in this class.`}</p>
        {!closed && <p className="mt-2 text-sm"><a className={link} href="/student/attendance">Attendance record</a></p>}
      </Card>
      <Card>
        <Heading>Lectures</Heading>
        <p className="text-sm">{taught} class diary {taught === 1 ? 'entry' : 'entries'} published.</p>
        {!closed && <p className="mt-2 flex flex-wrap gap-4 text-sm"><a className={link} href={`/student/diary?class=${cls.id}`}>What was taught</a><a className={link} href="/student/live-classes">Live classes</a><a className={link} href="/student/timetable">Timetable</a></p>}
      </Card>
    </div>
  )
}
