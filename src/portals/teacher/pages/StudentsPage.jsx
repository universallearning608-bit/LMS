import { useState } from 'react'
import { Button, Tabs, ring, tones } from '../../../components/portal/ui'
import { Bar, Chip, Empty, Pick, Search, Stats, Table, link, note } from '../components/kit'
import { classOption, classTitle, group } from '../lib/classes'
import { active, attendance, average, riskReasons, total } from '../lib/grades'
import { csv, download, xlsx } from '../lib/office'
import { directory } from '../services/directory'
import { useData } from '../services/teacherApi'
import Students, { Report } from './class/Students'
import { pendingInvite, summary } from '../lib/enrolment'

/* A class is chosen first; the list across all classes is the second view. */
export default function StudentsPage() {
  const data = useData()
  const open = data.classes.filter((c) => c.status !== 'archived')
  const [view, setView] = useState('class')
  const [classId, setClassId] = useState(() => new URLSearchParams(window.location.search).get('class') ?? '')
  const cls = open.find((c) => c.id === classId)
  const choose = (id) => { setClassId(id); window.history.replaceState(null, '', id ? `/teacher/students?class=${id}` : '/teacher/students') }

  return (
    <>
      <Stats items={summary(data.classes)} />
      <div className="my-4 flex flex-wrap items-center gap-3">
        <div className="mr-auto"><Tabs label="View" value={view} onChange={setView} options={[['class', 'By class'], ['all', 'All students']]} /></div>
        {view === 'class' && cls && <Pick label="Class" value={cls.id} onChange={choose} options={[...open.map(classOption), ['', 'Choose another class']]} />}
      </div>
      {!open.length ? <Empty>Create a class first, in <a className={link} href="/teacher/class-management">Class management</a>.</Empty>
        : view === 'all' ? <Everyone />
        : cls ? <Students key={cls.id} cls={cls} />
        : (
          <>
            <p className={`mb-3 ${note}`}>Choose a class to view and manage its students.</p>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {open.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => choose(c.id)} className={`block h-full w-full rounded-3xl p-5 text-left ${tones[c.tone]} ${ring}`}>
                    <span className="block text-sm text-night/60">{c.code}</span>
                    <span className="mt-1 block font-display text-lg font-semibold tracking-tight">{classTitle(c)}</span>
                    <span className="mt-2 block text-sm">{active(c).length} of {c.capacity} enrolled</span>
                    <span className="block text-sm text-night/60">{c.students.filter(pendingInvite).length} invitations pending, {c.students.filter((s) => s.status === 'inactive').length} inactive</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
    </>
  )
}

/* One row per student account, however many of your classes they are enrolled in. */
function Everyone() {
  const data = useData()
  const classes = data.classes.filter((c) => c.status !== 'archived')
  const [classId, setClassId] = useState('')
  const [search, setSearch] = useState('')
  const [only, setOnly] = useState('')
  const [report, setReport] = useState(null)
  const rows = [...directory(classes).values()].map((account) => {
    const enrolled = account.classes.filter((x) => x.record.status === 'active')
    const counted = enrolled.filter((x) => !classId || x.cls.id === classId).map(({ cls, record }) => ({ cls, record, a: attendance(cls, record.id).percent, t: total(cls, record.id), why: riskReasons(cls, record.id) }))
    return { s: account, enrolled, counted, a: average(counted.map((x) => x.a)), t: average(counted.map((x) => x.t)), risk: counted.some((x) => x.why.length) }
  }).filter((r) => r.counted.length && `${r.s.name} ${r.s.register} ${r.s.email}`.toLowerCase().includes(search.toLowerCase()) && (!only || r.risk))
  const out = () => [['Name', 'Student ID', 'Email', 'Department', 'Programme', 'Semester', 'Enrolled classes', 'Attendance %', 'Marks %'], ...rows.map(({ s, counted, a, t }) => [s.name, s.register, s.email, s.department, s.programme, s.semester, counted.map((x) => classTitle(x.cls)).join('; '), a ?? '', t ?? ''])]

  return (
    <>
      <Bar>
        <div className="mr-auto flex flex-wrap gap-2">
          <Search value={search} onChange={setSearch} label="Search students" />
          <Pick label="Class" value={classId} onChange={setClassId} options={[['', 'All classes'], ...classes.map(classOption)]} />
          <Pick label="Show" value={only} onChange={setOnly} options={[['', 'Everyone'], ['risk', 'Needs support']]} />
        </div>
        <Button variant="light" disabled={!rows.length} onClick={() => download('Students.xlsx', xlsx(out()))}>Excel</Button>
        <Button variant="light" disabled={!rows.length} onClick={() => download('Students.csv', csv(out()))}>CSV</Button>
        
      </Bar>
      <p className={`mb-3 ${note}`}>{rows.length} student accounts. Attendance and marks are averaged over the classes shown.</p>
      {!classes.length ? <Empty>Create a class first.</Empty> : (
        <Table head={['Student', 'Student ID', 'Enrolled classes (open a report)', 'Attendance', 'Marks', '']} empty="No students match." rows={rows.map(({ s, enrolled, a, t, risk }) => ({
          key: s.register,
          sort: [s.name, s.register, enrolled.length, a ?? -1, t ?? -1],
          cells: [
            <><span className="block font-medium">{s.name}</span><span className="text-xs text-night/50">{s.email}</span></>,
            s.register,
            <span className="flex flex-col items-start gap-1">{enrolled.map(({ cls, record }) => <button key={cls.id} type="button" className={`text-left ${link}`} onClick={() => setReport({ c: cls, s: record })}>{cls.subject}, {group(cls)}</button>)}</span>,
            a == null ? '-' : <Chip tone={risk ? 'bad' : 'good'}>{a}%</Chip>, t ?? '-',
            <span className="flex justify-end gap-3">{risk && <Chip tone="bad">Support</Chip>}<a className={link} href={`/teacher/messages?to=${s.id}`}>Message</a></span>,
          ],
        }))} />
      )}
      {report && <Report cls={report.c} student={report.s} onClose={() => setReport(null)} />}
    </>
  )
}
