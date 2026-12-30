import { classOption, classTitle, group } from '../lib/classes'
import { useState } from 'react'
import { Button, Card, Heading, Progress } from '../../../components/portal/ui'
import { Empty, Pick, Stats, Table, note } from '../components/kit'
import { Bars } from '../components/lazyCharts'
import { active, attendance, average, examMax, examResult, gradeLetter, progress, riskReasons, total } from '../lib/grades'
import { csv, download, xlsx } from '../lib/office'
import { toast } from '../services/notify'
import { useData } from '../services/teacherApi'

const share = (done, all) => (all ? Math.round((done / all) * 100) : null)
const short = (c) => `${c.code} ${group(c)}`

/* the six downloadable reports: each returns a header row and data rows */
const reports = {
  'Student list': (list) => [['Class', 'Name', 'Student ID', 'Email', 'Department', 'Programme', 'Semester'], ...list.flatMap((c) => active(c).map((s) => [short(c), s.name, s.register, s.email, s.department, s.programme, s.semester]))],
  Attendance: (list) => [['Class', 'Name', 'Student ID', 'Attended', 'Held', 'Percent'], ...list.flatMap((c) => active(c).map((s) => { const a = attendance(c, s.id); return [short(c), s.name, s.register, a.attended, a.held, a.percent ?? ''] }))],
  'Assignment submissions': (list) => [['Class', 'Assignment', 'Name', 'Student ID', 'Handed in', 'Marks', 'Out of'], ...list.flatMap((c) => c.assignments.flatMap((a) => active(c).map((s) => [short(c), a.title, s.name, s.register, a.work[s.id]?.at ?? 'No', a.work[s.id]?.marks ?? '', a.max])))],
  'Exam results': (list) => [['Class', 'Quiz or exam', 'Name', 'Student ID', 'Score', 'Out of'], ...list.flatMap((c) => c.exams.flatMap((e) => active(c).map((s) => { const r = examResult(e, s.id); return [short(c), e.title, s.name, s.register, !e.work[s.id] ? 'Not attempted' : r.pending ? 'Not marked' : r.score, examMax(e)] })))],
  'Student performance': (list) => [['Class', 'Name', 'Student ID', 'Total %', 'Grade', 'Attendance %', 'Work handed in %', 'Needs support'], ...list.flatMap((c) => active(c).map((s) => { const t = total(c, s.id); return [short(c), s.name, s.register, t ?? '', gradeLetter(t, c), attendance(c, s.id).percent ?? '', progress(c, s.id), riskReasons(c, s.id).join('; ')] }))],
  'Class summary': (list) => [['Class', 'Subject', 'Year', 'Semester', 'Students', 'Average marks %', 'Average attendance %', 'Modules taught', 'Modules'], ...list.map((c) => [short(c), c.subject, c.academicYear, c.semester, active(c).length, average(active(c).map((s) => total(c, s.id))) ?? '', average(active(c).map((s) => attendance(c, s.id).percent)) ?? '', c.modules.filter((m) => m.taught).length, c.modules.length])],
}

export default function Reports() {
  const { classes } = useData()
  const [f, setF] = useState({ cls: '', subject: '', semester: '', year: '' })
  const list = classes.filter((c) => c.status !== 'archived' && (!f.cls || c.id === f.cls) && (!f.subject || c.subject === f.subject) && (!f.semester || String(c.semester) === f.semester) && (!f.year || c.academicYear === f.year))
  const options = (all, pairs) => [['', all], ...[...new Map(pairs)].map(([v, t]) => [String(v), t])]
  const pick = (key, label, all, value) => <Pick label={label} value={f[key]} onChange={(v) => setF({ ...f, [key]: v })} options={options(all, classes.map(value))} />

  const students = list.flatMap((c) => active(c).map((s) => ({ s, c, t: total(c, s.id), a: attendance(c, s.id).percent, done: progress(c, s.id), why: riskReasons(c, s.id) })))
  const per = (fn) => list.map((c) => ({ name: short(c), value: fn(c) })).filter((x) => x.value != null)
  const subjects = [...new Set(list.map((c) => c.subject))].map((name) => ({ name, value: average(list.filter((c) => c.subject === name).flatMap((c) => active(c).map((s) => total(c, s.id)))) })).filter((x) => x.value != null)
  const charts = [
    ['Subject-wise marks', subjects],
    ['Class average marks', per((c) => average(active(c).map((s) => total(c, s.id))))],
    ['Assignment completion', per((c) => { const a = c.assignments.filter((x) => x.published); return share(a.reduce((n, x) => n + active(c).filter((s) => x.work[s.id]).length, 0), a.length * active(c).length) })],
    ['Quiz and exam performance', per((c) => average(c.exams.flatMap((e) => active(c).map((s) => { const r = examResult(e, s.id); return r.score == null || r.pending ? null : (r.score / examMax(e)) * 100 }))))],
    ['Attendance', per((c) => average(active(c).map((s) => attendance(c, s.id).percent)))],
  ]
  const top = students.filter((x) => x.t != null).sort((a, b) => b.t - a.t).slice(0, 5)
  const risk = students.filter((x) => x.why.length)
  const marks = average(students.map((x) => x.t))
  const att = average(students.map((x) => x.a))
  const save = (name, kind) => {
    download(`${name}.${kind}`, (kind === 'csv' ? csv : xlsx)(reports[name](list).map((r) => r.map((v) => (v == null ? '' : String(v))))))
    toast(`${name} downloaded`)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {pick('cls', 'Class', 'All classes', classOption)}
        {pick('subject', 'Subject', 'All subjects', (c) => [c.subject, c.subject])}
        {pick('semester', 'Semester', 'All semesters', (c) => [c.semester, `Semester ${c.semester}`])}
        {pick('year', 'Academic year', 'All years', (c) => [c.academicYear, c.academicYear])}
      </div>
      {!list.length ? <Empty>No class matches these filters.</Empty> : (
        <>
          <Stats items={[['Class average', marks == null ? '-' : `${marks}%`], ['Attendance', att == null ? '-' : `${att}%`], ['Work handed in', students.length ? `${average(students.map((x) => x.done))}%` : '-'], ['Need support', risk.length]]} />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {charts.map(([title, data]) => <Card key={title}><Heading>{title}</Heading>{data.length ? <Bars data={data} /> : <p className={note}>No data yet.</p>}</Card>)}
            <Card>
              <Heading>Course completion</Heading>
              <ul className="space-y-3">{list.map((c) => { const pct = share(c.modules.filter((m) => m.taught).length, c.modules.length) ?? 0; return <li key={c.id} className="text-sm"><span className="flex justify-between gap-3"><span className="truncate">{classTitle(c)}</span><span className="tabular-nums">{pct}%</span></span><Progress value={pct} label={`${classTitle(c)} completion`} bar="bg-mint-deep" /></li> })}</ul>
            </Card>
            <Card>
              <Heading>Top performers</Heading>
              <ol className="divide-y divide-night/8">{top.map((x, i) => <li key={x.c.id + x.s.id} className="flex justify-between gap-3 py-2 text-sm"><span>{i + 1}. {x.s.name}<span className="block text-night/50">{x.c.subject}</span></span><strong className="tabular-nums">{x.t}%</strong></li>)}</ol>
              {!top.length && <p className={note}>No marks yet.</p>}
            </Card>
          </div>
          <h3 className="font-display text-lg font-semibold">Student progress</h3>
          <Table head={['Student', 'Class', 'Marks %', 'Attendance %', 'Handed in %', 'Needs support']} empty="No students yet." rows={students.map((x) => ({
            key: x.c.id + x.s.id,
            sort: [x.s.name, short(x.c), x.t ?? -1, x.a ?? -1, x.done, x.why.length],
            cells: [x.s.name, short(x.c), x.t ?? '-', x.a ?? '-', x.done, x.why.join(', ') || '-'],
          }))} />
        </>
      )}
      <Card>
        <Heading>Download reports</Heading>
        <p className={note}>Each file follows the filters above.</p>
        <ul className="mt-2 divide-y divide-night/8">
          {Object.keys(reports).map((name) => (
            <li key={name} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"><span className="font-medium">{name}</span>
              <span className="flex gap-2"><Button variant="light" aria-label={`${name} CSV`} disabled={!list.length} onClick={() => save(name, 'csv')}>CSV</Button><Button variant="light" aria-label={`${name} Excel`} disabled={!list.length} onClick={() => save(name, 'xlsx')}>Excel</Button></span></li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
