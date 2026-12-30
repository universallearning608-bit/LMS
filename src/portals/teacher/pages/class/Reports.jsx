import { useState } from 'react'
import { Button, Card, Heading } from '../../../../components/portal/ui'
import { Chip, Table, link, note } from '../../components/kit'
import { active, attendance, gradeLetter, niceWhen, progress, riskReasons, total } from '../../lib/grades'
import { csv, download, xlsx } from '../../lib/office'
import { Report } from './Students'

export default function Reports({ cls }) {
  const [student, setStudent] = useState(null)
  const students = active(cls)
  const risk = students.map((s) => ({ s, why: riskReasons(cls, s.id) })).filter((r) => r.why.length)
  const summary = () => [['Name', 'Register number', 'Attendance %', 'Total %', 'Grade', 'Work handed in %', 'Needs support'],
    ...students.map((s) => { const t = total(cls, s.id); return [s.name, s.register, attendance(cls, s.id).percent ?? '', t ?? '', gradeLetter(t, cls), progress(cls, s.id), riskReasons(cls, s.id).join('; ')] })]

  return (
    <div className="space-y-4">
      <Card>
        <Heading>Class report</Heading>
        <p className={note}>Attendance, marks, grade and progress for every student.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => download(`${cls.code} class report.xlsx`, xlsx(summary()))}>Download Excel</Button>
          <Button variant="light" onClick={() => download(`${cls.code} class report.csv`, csv(summary()))}>Download CSV</Button>
        </div>
      </Card>
      <h3 className="font-display text-lg font-semibold">Students who need support</h3>
      <Table head={['Student', 'Why', '']} empty="No one is flagged right now." rows={risk.map(({ s, why }) => ({
        key: s.id,
        cells: [<span className="font-medium">{s.name}</span>, <span className="flex flex-wrap gap-1">{why.map((w) => <Chip key={w} tone="bad">{w}</Chip>)}</span>, <button type="button" className={link} onClick={() => setStudent(s)}>Progress report</button>],
      }))} />
      <Card>
        <Heading>Activity log</Heading>
        <ul className="max-h-72 overflow-y-auto text-sm">
          {cls.log.map((l, i) => <li key={i} className="flex justify-between gap-3 py-1.5"><span>{l.text}</span><span className="shrink-0 text-night/45">{niceWhen(l.at)}</span></li>)}
        </ul>
        {!cls.log.length && <p className={note}>Changes you make in this class are listed here.</p>}
        {cls.log.length > 0 && <button type="button" className={`mt-2 ${link}`} onClick={() => download(`${cls.code} activity.csv`, csv([['When', 'What'], ...cls.log.map((l) => [l.at, l.text])]))}>Download CSV</button>}
      </Card>
      {student && <Report cls={cls} student={student} onClose={() => setStudent(null)} />}
    </div>
  )
}
