/* Who the teacher is talking to: a summary under the chat header. */
import { Button } from '../../../components/portal/ui'
import { classTitle } from '../lib/classes'
import { attendance, average, gradeLetter, riskReasons, total } from '../lib/grades'
import { Chip } from './kit'

const overview = (enrolled) => ({
  attendance: average(enrolled.map(({ cls, record }) => attendance(cls, record.id).percent)),
  marks: average(enrolled.map(({ cls, record }) => total(cls, record.id))),
})
const Facts = ({ rows }) => <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">{rows.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[11px] text-night/50">{k}</dt><dd className="text-sm font-medium break-words">{v || '-'}</dd></div>)}</dl>
const facts = ({ student, enrolled }) => {
  const join = (f) => [...new Set(enrolled.map(f).filter(Boolean))].join(', ')
  return [
    ['Full name', student.name], ['Roll number', student.register], ['Email', student.email],
    ['Class, year and section', join(({ cls }) => classTitle(cls).split(' – ').slice(1).join(', '))],
    ['Department', join(({ cls, record }) => record.department || cls.department)], ['Programme', join(({ cls, record }) => record.programme || cls.programme)],
    ['Your subjects', join(({ cls }) => cls.subject)],
  ]
}

export function InfoPanel({ person, onProfile }) {
  const o = overview(person.enrolled)
  const why = person.enrolled.flatMap(({ cls, record }) => riskReasons(cls, record.id).map((w) => `${cls.subject}: ${w}`))
  return (
    <section aria-label="Student information" className="max-h-[55%] shrink-0 space-y-3 overflow-y-auto border-b border-night/8 bg-white px-4 py-3">
      <Facts rows={[...facts(person), ['Attendance', o.attendance == null ? '-' : `${o.attendance}%`], ['Average marks', o.marks == null ? '-' : `${o.marks}%, grade ${gradeLetter(o.marks)}`]]} />
      {why.length > 0 && <div className="flex flex-wrap gap-1">{why.map((w) => <Chip key={w} tone="bad">{w}</Chip>)}</div>}
      <Button variant="light" onClick={onProfile}>Open full profile</Button>
    </section>
  )
}

