/* The roster and academic records of one class, current or archived. Read only. */
import Modal from '../../../../assignments/Modal'
import { Button } from '../../../../components/portal/ui'
import { classTitle } from '../../lib/classes'
import { ENROLMENT } from '../../lib/enrolment'
import { attendance, gradeLetter, niceDate, total } from '../../lib/grades'
import { csv, download, xlsx } from '../../lib/office'
import { Stats, Table, note } from '../kit'
import { STATUS, isMarked } from '../attendance/model'

export const rosterRows = (cls) => [['Name', 'Roll number', 'Registration ID', 'Email', 'Enrolment', 'Attendance %', 'Marks %', 'Grade'],
  ...cls.students.map((s) => { const t = total(cls, s.id); return [s.name, s.register, s.regId ?? '', s.email, ENROLMENT[s.status]?.[0] ?? s.status, attendance(cls, s.id).percent ?? '', t ?? '', t == null ? '' : gradeLetter(t, cls)] })]

export default function ClassRecords({ cls, onClose }) {
  const sessions = cls.sessions.filter((s) => s.status !== 'cancelled' && isMarked(s)).sort((a, b) => b.date.localeCompare(a.date))
  const file = `${cls.code} ${cls.section} ${cls.academicYear}`
  return (
    <Modal title={classTitle(cls)} onClose={onClose} wide>
      <p className={`mb-3 ${note}`}>{cls.code}, {cls.academicYear}, semester {cls.semester}, section {cls.section}{cls.status === 'archived' && '. Archived'}</p>
      <Stats items={[['Students on record', cls.students.length], ['Attendance sessions', sessions.length], ['Assignments', cls.assignments.length], ['Quizzes and exams', cls.exams.length]]} />
      <div className="my-3 flex flex-wrap gap-2">
        <Button variant="light" onClick={() => download(`${file} records.xlsx`, xlsx(rosterRows(cls)))}>Excel</Button>
        <Button variant="light" onClick={() => download(`${file} records.csv`, csv(rosterRows(cls)))}>CSV</Button>
      </div>
      <h3 className="mb-1 text-sm font-semibold">Roster and results</h3>
      <Table head={['Student', 'Roll number', 'Enrolment', 'Attendance', 'Marks']} empty="No students on record."
        rows={cls.students.map((s) => {
          const a = attendance(cls, s.id).percent
          const t = total(cls, s.id)
          const [state] = ENROLMENT[s.status] ?? ENROLMENT.withdrawn
          return { key: s.id, sort: [s.name, s.register, state, a ?? -1, t ?? -1], cells: [s.name, s.register, state, a == null ? '-' : `${a}%`, t == null ? '-' : `${t}% (${gradeLetter(t, cls)})`] }
        })} />
      {[['Attendance record', sessions.map((s) => [s.id, `${niceDate(s.date)}${s.start ? `, ${s.start}` : ''}`, STATUS.map(([code, name]) => `${Object.values(s.marks).filter((m) => m === code).length} ${name.toLowerCase()}`).join(', ')])],
        ['Assignments', cls.assignments.map((a) => [a.id, a.title, `${Object.keys(a.work).length} submissions`])],
        ['Quizzes and exams', cls.exams.map((e) => [e.id, e.title, `${Object.keys(e.work).length} attempts`])]].map(([heading, rows]) => rows.length > 0 && (
        <section key={heading} className="mt-4">
          <h3 className="text-sm font-semibold">{heading}</h3>
          <ul className="divide-y divide-night/6 text-sm">{rows.map(([id, label, value]) => <li key={id} className="flex justify-between gap-3 py-1.5"><span>{label}</span><span className="shrink-0 text-night/60">{value}</span></li>)}</ul>
        </section>
      ))}
    </Modal>
  )
}
