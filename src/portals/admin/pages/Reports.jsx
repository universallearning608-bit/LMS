import { useState } from 'react'
import { field, Pick, Stats } from '../../teacher/components/kit'
import { average, niceDate, total } from '../../teacher/lib/grades'
import { DataTable, Exports, Intro, Meter, options, Panel, Person, pct, Spacer, Toolbar, unique } from '../components/kit'
import { Columns, Donut, Trend } from '../components/lazyCharts'
import { attendanceTrend, completion, groupAverage, presentShare, sessionsOf, useActivity, useAdmin, useInstitution } from '../services/store'

/* every report uses the same four filters. The date range limits sessions, assessments and activity. */
function useReport() {
  const { classes, students, educators, exams } = useInstitution()
  const activity = useActivity()
  const [f, setF] = useState({ year: '2026-27', semester: '', department: '', from: '', to: '' })
  const inRange = (d) => (!f.from || d.slice(0, 10) >= f.from) && (!f.to || d.slice(0, 10) <= f.to)
  const scope = classes.filter((c) => (!f.year || c.academicYear === f.year) && (!f.semester || c.semester === f.semester) && (!f.department || c.department === f.department))
    .map((c) => ({ ...c, sessions: c.sessions.filter((x) => inRange(x.date)) }))
  const ids = new Set(scope.map((c) => c.id))
  const registers = new Set(scope.flatMap((c) => c.students.filter((x) => x.status === 'active').map((x) => x.register.trim().toLowerCase())))
  const set = (k) => (v) => setF({ ...f, [k]: v })
  const bar = (name, head, rows) => (
    <Toolbar>
      <Pick label="Academic year" value={f.year} onChange={set('year')} options={options(unique(classes.map((c) => c.academicYear)), 'All years')} />
      <Pick label="Semester" value={f.semester} onChange={set('semester')} options={[['', 'All semesters'], ...unique(classes.map((c) => c.semester)).map((x) => [x, `Semester ${x}`])]} />
      <Pick label="Department" value={f.department} onChange={set('department')} options={options(unique(classes.map((c) => c.department)), 'All departments')} />
      <label className="text-sm">From <input type="date" className={`${field} !mt-0 !w-auto`} value={f.from} onChange={(e) => set('from')(e.target.value)} /></label>
      <label className="text-sm">To <input type="date" className={`${field} !mt-0 !w-auto`} value={f.to} onChange={(e) => set('to')(e.target.value)} /></label>
      <Spacer /><Exports name={name} head={head} rows={rows} />
    </Toolbar>
  )
  /* figures for the filtered classes only */
  const people = students.filter((x) => registers.has(x.key)).map((x) => {
    const mine = scope.flatMap((c) => c.students.filter((r) => r.status === 'active' && r.register.trim().toLowerCase() === x.key).map((r) => ({ c, r })))
    const marks = mine.flatMap(({ c, r }) => c.sessions.map((s) => s.marks[r.id]).filter(Boolean))
    const submitted = mine.flatMap(({ c, r }) => [...c.assignments, ...c.exams].filter((i) => i.published && i.work[r.id])).length
    const set_ = mine.flatMap(({ c }) => [...c.assignments, ...c.exams].filter((i) => i.published && (i.due ?? i.end) < new Date().toISOString())).length
    return { ...x, attendancePct: marks.length ? Math.round((marks.filter((m) => m !== 'A').length / marks.length) * 100) : null, performance: average(mine.map(({ c, r }) => total(c, r.id))), engagement: set_ ? Math.min(100, Math.round((submitted / set_) * 100)) : null }
  })
  return { f, scope, people, educators: educators.filter((e) => !f.department || e.department === f.department), exams: exams.filter((e) => ids.has(e.cls.id) && inRange(e.start)), activity: activity.filter((a) => inRange(new Date(a.at).toLocaleDateString('en-CA'))), bar }
}
const byDept = (scope, key) => groupAverage(scope.map((c) => ({ ...c, v: typeof key === 'function' ? key(c) : c[key] })).filter((c) => c.v != null), 'department', 'v')
const classAttendance = (c) => average(c.sessions.map((x) => (Object.keys(x.marks).length ? presentShare(x) : null)))

export function AcademicReport() {
  const { scope, people, bar } = useReport()
  const rows = scope.filter((c) => c.performance != null)
  return (
    <>
      {bar('academic performance', ['Class', 'Department', 'Programme', 'Average %'], rows.map((c) => [c.title, c.department, c.programme, c.performance]))}
      <Stats items={[['Classes', scope.length], ['Students', people.length], ['Average result', pct(average(rows.map((c) => c.performance)))], ['Assessment completion', pct(average(scope.map(completion)))]]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Department comparison"><Columns data={byDept(scope, 'performance')} unit="%" max={100} /></Panel>
        <Panel title="Programme performance"><Columns data={groupAverage(scope, 'programme', 'performance')} unit="%" max={100} /></Panel>
      </div>
      <DataTable rows={rows} columns={[['Class', (c) => c.title, (c) => c.title], ['Department', (c) => c.department, (c) => c.department], ['Average', (c) => <Meter value={c.performance} tone="bg-rotation-3" />, (c) => c.performance]]} />
    </>
  )
}

export function AttendanceReport() {
  const { scope, bar } = useReport()
  const rows = scope.map((c) => ({ ...c, value: classAttendance(c), held: c.sessions.filter((x) => Object.keys(x.marks).length).length })).filter((c) => c.held)
  return (
    <>
      {bar('attendance report', ['Class', 'Department', 'Sessions held', 'Attendance %'], rows.map((c) => [c.title, c.department, c.held, c.value]))}
      <Stats items={[['Average attendance', pct(average(rows.map((c) => c.value)))], ['Sessions held', sessionsOf(rows).filter((x) => Object.keys(x.marks).length).length], ['Classes', rows.length]]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="By department"><Columns data={byDept(rows, 'value')} unit="%" max={100} /></Panel>
        <Panel title="Weekly trend, last 8 weeks"><Trend data={attendanceTrend(scope, 8)} unit="%" max={100} /></Panel>
      </div>
      <DataTable rows={rows} columns={[['Class', (c) => c.title, (c) => c.title], ['Sessions', (c) => c.held, (c) => c.held], ['Attendance', (c) => <Meter value={c.value} />, (c) => c.value]]} />
    </>
  )
}

export function EducatorReport() {
  const { scope, educators, activity, bar } = useReport()
  const rows = educators.map((e) => {
    const mine = scope.filter((c) => c.facultyId === e.id)
    return { ...e, classes: mine.length, sessions: sessionsOf(mine).filter((x) => Object.keys(x.marks).length).length, assessments: mine.reduce((n, c) => n + c.exams.length + c.assignments.length, 0), curriculum: mine.filter((c) => c.curriculumStatus === 'Published').length, actions: activity.filter((a) => a.user === e.name).length }
  })
  return (
    <>
      {bar('educator activity', ['Educator', 'Department', 'Classes', 'Attendance submitted', 'Assessments set', 'Curricula published', 'Logged actions'], rows.map((r) => [r.name, r.department, r.classes, r.sessions, r.assessments, r.curriculum, r.actions]))}
      <Panel title="Attendance submissions by educator"><Columns data={rows.filter((r) => r.sessions).map((r) => ({ name: r.name.replace(/^\S+\.\s/, ''), value: r.sessions }))} /></Panel>
      <DataTable rows={rows} columns={[['Educator', (r) => <Person name={r.name} sub={r.department} photo={r.photo} href={`/admin/educators?id=${r.id}`} />, (r) => r.name], ['Classes', (r) => r.classes, (r) => r.classes], ['Attendance submitted', (r) => r.sessions, (r) => r.sessions], ['Assessments set', (r) => r.assessments, (r) => r.assessments], ['Curricula published', (r) => r.curriculum], ['Logged actions', (r) => r.actions, (r) => r.actions]]} />
    </>
  )
}

export function StudentReport() {
  const s = useAdmin()
  const { people, bar } = useReport()
  const bands = [['Below 50', 0, 50], ['50 to 60', 50, 61], ['61 to 70', 61, 71], ['71 to 80', 71, 81], ['81 to 100', 81, 101]].map(([name, lo, hi]) => ({ name, value: people.filter((x) => x.performance >= lo && x.performance < hi && x.performance != null).length }))
  return (
    <>
      {bar('student performance', ['Student', 'ID', 'Department', 'Result %', 'Attendance %', 'Engagement %'], people.map((x) => [x.name, x.register, x.department, x.performance ?? '', x.attendancePct ?? '', x.engagement ?? '']))}
      <Stats items={[['Students', people.length], ['Average result', pct(average(people.map((x) => x.performance)))], ['Engagement', pct(average(people.map((x) => x.engagement)))], ['Below pass mark', people.filter((x) => x.performance != null && x.performance < s.settings.passMark).length]]} />
      <Panel title="Result distribution"><Columns data={bands} /></Panel>
      <DataTable rows={people} keyOf={(x) => x.key} columns={[['Student', (x) => <Person name={x.name} sub={x.register} />, (x) => x.name], ['Result', (x) => <Meter value={x.performance} tone="bg-rotation-3" />, (x) => x.performance], ['Attendance', (x) => <Meter value={x.attendancePct} />, (x) => x.attendancePct], ['Engagement', (x) => <Meter value={x.engagement} />, (x) => x.engagement]]} />
      <Intro>Engagement is the share of due assignments and assessments a student has handed in.</Intro>
    </>
  )
}

export function Analytics() {
  const s = useAdmin()
  const { scope, people, exams, activity, bar } = useReport()
  const created = [...Map.groupBy(scope.filter((c) => c.createdAt), (c) => c.createdAt.slice(0, 7))].sort().map(([k, v]) => ({ name: niceDate(`${k}-01`).slice(2), value: v.length }))
  const done = exams.filter((e) => e.status === 'Completed' && e.of)
  const summary = [...Map.groupBy(scope, (c) => c.department)].map(([name, list]) => ({ name, classes: list.length, students: people.filter((x) => x.department === name).length, attendance: average(list.map(classAttendance)), result: average(list.map((c) => c.performance)), participation: average(done.filter((e) => e.cls.department === name).map((e) => Math.round((e.sat / e.of) * 100))) }))
  return (
    <>
      {bar('institution analytics', ['Department', 'Classes', 'Students', 'Attendance %', 'Result %', 'Participation %'], summary.map((r) => [r.name, r.classes, r.students, r.attendance ?? '', r.result ?? '', r.participation ?? '']))}
      <Stats items={[['Students enrolled', people.length], ['Classes created', scope.length], ['Assessment participation', pct(average(done.map((e) => Math.round((e.sat / e.of) * 100))))], ['Logged actions', activity.length]]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Student enrolment"><Trend data={[...s.history.enrolment, ['Dec', people.length]].map(([name, value]) => ({ name, value }))} /><p className="text-xs text-night/45">Earlier months are institution-wide sample history, not filtered.</p></Panel>
        <Panel title="Classes created by month"><Columns data={created} /></Panel>
        <Panel title="Institutional activity by type" className="lg:col-span-2"><Donut data={[...Map.groupBy(activity, (a) => a.type)].map(([name, v]) => ({ name, value: v.length }))} /></Panel>
      </div>
      <h2 className="font-display text-lg font-semibold">Department comparison</h2>
      <DataTable rows={summary} keyOf={(r) => r.name} columns={[['Department', (r) => r.name, (r) => r.name], ['Classes', (r) => r.classes, (r) => r.classes], ['Students', (r) => r.students, (r) => r.students], ['Attendance', (r) => <Meter value={r.attendance} />, (r) => r.attendance], ['Result', (r) => <Meter value={r.result} tone="bg-rotation-3" />, (r) => r.result], ['Participation', (r) => <Meter value={r.participation} />, (r) => r.participation]]} />
    </>
  )
}
