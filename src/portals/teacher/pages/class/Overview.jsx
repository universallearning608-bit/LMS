import { published } from '../../../../announcements/model'
import { Card, Heading, Progress } from '../../../../components/portal/ui'
import { Stats, link, note } from '../../components/kit'
import { sessionName } from '../../components/sessionForm'
import { active, attendance, average, niceDate, niceWhen, riskReasons, today, toMark, total } from '../../lib/grades'

export default function Overview({ cls, open }) {
  const students = active(cls)
  const att = average(students.map((s) => attendance(cls, s.id).percent))
  const marks = average(students.map((s) => total(cls, s.id)))
  const taught = cls.modules.filter((m) => m.taught).length
  const next = cls.sessions.filter((s) => s.date >= today() && s.status !== 'cancelled').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
  const steps = [
    ['Set up the curriculum', cls.curriculum, 'curriculum'], ['Add students', students.length, 'students'], ['Set the weekly timetable', cls.sessions.length, 'timetable'], ['Create an assignment', cls.assignments.length, 'assignments'], ['Create a quiz', cls.exams.length, 'assessments'],
    ['Publish an announcement', published(cls).length > 0, 'announcements'], ['Take attendance', cls.sessions.some((s) => Object.keys(s.marks).length), 'attendance'], ['Add course material', cls.modules.length, 'materials'],
  ].filter(([, done]) => !done)

  return (
    <div className="space-y-4">
      <Stats items={[['Average attendance', att == null ? '-' : `${att}%`], ['Class average', marks == null ? '-' : `${marks}%`], ['To be marked', toMark(cls).reduce((n, m) => n + m.count, 0)], ['Need support', students.filter((s) => riskReasons(cls, s.id).length).length]]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <Heading>About this class</Heading>
          <p className="text-sm">{cls.description || 'No description yet.'}</p>
          <dl className="mt-3 space-y-1.5 text-sm">
            {[['Subject', `${cls.subject} (${cls.code})`], ['Strength', `${students.length} enrolled, ${cls.expected} expected, ${cls.capacity} maximum`]].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-night/55">{k}</dt><dd className="text-right">{v}</dd></div>)}
          </dl>
        </Card>
        <Card>
          <div className="flex items-baseline justify-between"><Heading>Next teaching sessions</Heading><button type="button" className={link} onClick={() => open('timetable')}>Open timetable</button></div>
          <ul className="text-sm">{next.map((s) => <li key={s.id} className="py-1.5"><strong>{niceWhen(`${s.date}T${s.start}`)}</strong> {sessionName(s)}, {s.room || s.delivery}</li>)}</ul>
          {!next.length && <p className={note}>Nothing scheduled.</p>}
        </Card>
        <Card>
          <Heading>Course completion</Heading>
          <p className="mb-3 text-sm"><strong className="font-display text-3xl">{taught}</strong> of {cls.modules.length} modules taught</p>
          <Progress value={cls.modules.length ? (taught / cls.modules.length) * 100 : 0} label="Course completion" bar="bg-mint-deep" />
        </Card>
        <Card>
          <Heading>{steps.length ? 'Finish setting up' : 'Student self-enrolment'}</Heading>
          {steps.length > 0
            ? <ul className="space-y-2">{steps.map(([text, , tab]) => <li key={tab}>{tab === 'students' ? <a className={link} href={`/teacher/students?class=${cls.id}`}>{text} in Student management</a> : <button type="button" className={link} onClick={() => open(tab)}>{text}</button>}</li>)}</ul>
            : <p className={note}>{cls.selfEnrol ? <>Class code <strong className="font-mono text-lg text-night">{cls.joinCode}</strong></> : <>Self-enrolment is off. Turn it on in <a className={link} href={`/teacher/students?class=${cls.id}`}>Student management</a>.</>}</p>}
        </Card>
      </div>
    </div>
  )
}
