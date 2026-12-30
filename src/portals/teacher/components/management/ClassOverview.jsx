/* One class as a whole, current or archived. Individual students and their results are in Student management. */
import Modal from '../../../../assignments/Modal'
import { latest } from '../../../../curriculum/model'
import { classTitle, roomOf, scheduleText } from '../../lib/classes'
import { seatsLeft } from '../../lib/enrolment'
import { active, niceDate } from '../../lib/grades'
import { educatorName } from '../../pages/Classes'
import { Stats, link, note } from '../kit'
import { STATUS, isMarked } from '../attendance/model'

export default function ClassOverview({ cls, status, onClose }) {
  const sessions = cls.sessions.filter((s) => s.status !== 'cancelled' && isMarked(s)).sort((a, b) => b.date.localeCompare(a.date))
  const facts = [['Course code', cls.code], ['Subject', cls.subject], ['Term', `${cls.academicYear}, semester ${cls.semester}`], ['Section', cls.section], ['Assigned educator', educatorName(cls)],
    ['Schedule', scheduleText(cls) || 'Not set'], ['Classroom', roomOf(cls) || 'Not set'], ['Curriculum', latest(cls) ? 'Published' : cls.curriculum ? 'Draft' : 'Not started'], ['Course modules', cls.modules.length]]
  return (
    <Modal title={classTitle(cls)} onClose={onClose} wide>
      <Stats items={[['Status', status], ['Enrolled students', active(cls).length], ['Seats available', Math.max(0, seatsLeft(cls))], ['Capacity', cls.capacity]]} />
      <dl className="mt-4 grid gap-x-4 gap-y-2 sm:grid-cols-3">{facts.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[11px] text-night/50">{k}</dt><dd className="text-sm font-medium break-words">{v}</dd></div>)}</dl>
      {[['Attendance record', sessions.map((s) => [s.id, `${niceDate(s.date)}${s.start ? `, ${s.start}` : ''}`, STATUS.map(([code, name]) => `${Object.values(s.marks).filter((m) => m === code).length} ${name.toLowerCase()}`).join(', ')])],
        ['Assignments', cls.assignments.map((a) => [a.id, a.title, `${Object.keys(a.work).length} submissions`])],
        ['Quizzes and exams', cls.exams.map((e) => [e.id, e.title, `${Object.keys(e.work).length} attempts`])]].map(([heading, rows]) => rows.length > 0 && (
        <section key={heading} className="mt-4">
          <h3 className="text-sm font-semibold">{heading}</h3>
          <ul className="divide-y divide-night/6 text-sm">{rows.map(([id, label, value]) => <li key={id} className="flex justify-between gap-3 py-1.5"><span>{label}</span><span className="shrink-0 text-night/60">{value}</span></li>)}</ul>
        </section>
      ))}
      <p className={`mt-4 ${note}`}>Student records, enrolment history and marks: <a className={link} href={`/teacher/students?class=${cls.id}`}>open in Student management</a>.</p>
    </Modal>
  )
}
