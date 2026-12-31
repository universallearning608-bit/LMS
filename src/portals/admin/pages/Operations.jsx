import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Drawer, Tabs } from '../../../components/portal/ui'
import CurriculumView from '../../../curriculum/View'
import { Chip, Empty, field, link, Pick, Search, Stats } from '../../teacher/components/kit'
import { average, niceDate, niceWhen, today, total } from '../../teacher/lib/grades'
import { DataTable, Exports, Intro, Meter, options, Panel, Person, pct, query, Spacer, Status, Toolbar, unique } from '../components/kit'
import { Columns, Donut, Trend } from '../components/lazyCharts'
import { act, attendanceTrend, clashIds, completion, groupAverage, presentShare, sessionsOf, useAdmin, useCan, useInstitution } from '../services/store'

const departments = (classes) => unique(classes.map((c) => c.department))
const DeptPick = ({ classes, value, onChange }) => <Pick label="Department" value={value} onChange={onChange} options={options(departments(classes), 'All departments')} />
const ClassLink = ({ c }) => <a className="font-medium hover:underline" href={`/admin/classes?id=${c.id}`}>{c.title}</a>
const who = (c) => c.educator?.name ?? 'Not assigned'
const shift = (date, days) => { const d = new Date(`${date}T12:00`); d.setDate(d.getDate() + days); return d.toLocaleDateString('en-CA') }

export function Timetable() {
  const { classes, live } = useInstitution()
  const [dept, setDept] = useState('')
  const [educator, setEducator] = useState('')
  const [week, setWeek] = useState(0)
  const monday = (() => { const d = new Date(`${today()}T12:00`); return shift(today(), -((d.getDay() + 6) % 7) + week * 7) })()
  const days = Array.from({ length: 6 }, (_, i) => shift(monday, i))
  const sessions = sessionsOf(live).filter((x) => (!dept || x.cls.department === dept) && (!educator || who(x.cls) === educator))
  const inWeek = sessions.filter((x) => days.includes(x.date))
  const clashes = clashIds(classes)
  /* one room or one educator cannot be in two places */
  const clash = (x) => sessionsOf(live).some((y) => y.cls.id !== x.cls.id && y.date === x.date && y.start < x.end && x.start < y.end && ((x.room && x.room === y.room) || (x.cls.facultyId && x.cls.facultyId === y.cls.facultyId)))
  const conflicted = inWeek.filter((x) => clash(x) || clashes.has(x.id))
  return (
    <>
      <Toolbar>
        <DeptPick classes={live} value={dept} onChange={setDept} />
        <Pick label="Educator" value={educator} onChange={setEducator} options={options(unique(live.map(who)), 'All educators')} />
        <Spacer />
        <Button variant="light" onClick={() => setWeek(week - 1)}>Previous</Button>
        <Button variant="light" onClick={() => setWeek(0)} disabled={!week}>This week</Button>
        <Button variant="light" onClick={() => setWeek(week + 1)}>Next</Button>
      </Toolbar>
      <p className="text-sm text-night/55">Week of {niceDate(monday)}: {inWeek.length} sessions, {conflicted.length ? `${conflicted.length} with a room or educator clash` : 'no clashes'}. Educators schedule their own sessions.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {days.map((d) => {
          const list = inWeek.filter((x) => x.date === d).sort((a, b) => a.start.localeCompare(b.start))
          return (
            <Card key={d} className="!p-4">
              <h2 className="mb-2 text-sm font-semibold">{new Date(`${d}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}</h2>
              <ul className="space-y-2">{list.map((x) => (
                <li key={x.cls.id + x.id} className={`rounded-2xl px-3 py-2 text-xs ${clash(x) || clashes.has(x.id) ? 'bg-danger/25' : 'bg-rotation-3/12'}`}>
                  <p className="font-semibold">{x.start} to {x.end} · {x.cls.subject}</p><p className="text-night/60">{who(x.cls)} · {x.room || x.delivery}</p>
                </li>
              ))}{!list.length && <li className="text-xs text-night/45">No sessions.</li>}</ul>
            </Card>
          )
        })}
      </div>
    </>
  )
}

export function Attendance() {
  const s = useAdmin()
  const can = useCan('operations')
  const { classes, students } = useInstitution()
  const [tab, setTab] = useState(query().get('tab') ?? 'overview')
  const [dept, setDept] = useState('')
  const [from, setFrom] = useState(shift(today(), -30))
  const [to, setTo] = useState(today())
  const [find, setFind] = useState('')
  const scope = classes.filter((c) => c.status === 'published' && (!dept || c.department === dept))
  const people = students.filter((x) => x.current.length && (!dept || x.department === dept))
  const threshold = s.settings.attendanceThreshold
  const low = people.filter((x) => x.attendancePct != null && x.attendancePct < threshold)
  const missing = scope.flatMap((c) => c.missingAttendance.map((x) => ({ ...x, id: c.id + x.id, cls: c })))
  const dated = sessionsOf(scope).filter((x) => x.date >= from && x.date <= to && Object.keys(x.marks).length).map((x) => ({ ...x, id: x.cls.id + x.id, share: presentShare(x) })).sort((a, b) => b.date.localeCompare(a.date))
  const byEducator = [...Map.groupBy(scope, who)].map(([name, list]) => ({ name, classes: list.length, missing: list.reduce((n, c) => n + c.missingAttendance.length, 0), submitted: list.reduce((n, c) => n + c.sessions.filter((x) => Object.keys(x.marks).length).length, 0) }))
  const studentRows = (list) => list.filter((x) => `${x.name} ${x.register}`.toLowerCase().includes(find.trim().toLowerCase()))
  const studentColumns = [['Student', (x) => <Person name={x.name} sub={x.register} />, (x) => x.name], ['Department', (x) => x.department, (x) => x.department], ['Classes', (x) => x.current.length], ['Attendance', (x) => <Meter value={x.attendancePct} tone={x.attendancePct < threshold ? 'bg-rotation-2' : 'bg-night'} />, (x) => x.attendancePct]]
  const sets = {
    overview: [['Department', 'Attendance %'], groupAverage(scope, 'department', 'attendancePct').map((d) => [d.name, d.value])],
    classes: [['Class', 'Educator', 'Attendance %'], scope.map((c) => [c.title, who(c), c.attendancePct ?? ''])],
    students: [['Student', 'ID', 'Attendance %'], studentRows(people).map((x) => [x.name, x.register, x.attendancePct ?? ''])],
    low: [['Student', 'ID', 'Attendance %'], studentRows(low).map((x) => [x.name, x.register, x.attendancePct])],
    educators: [['Educator', 'Classes', 'Submitted', 'Missing'], byEducator.map((e) => [e.name, e.classes, e.submitted, e.missing])],
    missing: [['Date', 'Time', 'Class', 'Educator'], missing.map((x) => [x.date, x.start, x.cls.title, who(x.cls)])],
    dates: [['Date', 'Class', 'Educator', 'Present %'], dated.map((x) => [x.date, x.cls.title, who(x.cls), x.share])],
  }
  return (
    <>
      <Stats items={[['Overall attendance', pct(average(people.map((x) => x.attendancePct)))], [`Below ${threshold}%`, low.length], ['Sessions not submitted', missing.length], ['Classes monitored', scope.length]]} />
      <Tabs label="Attendance view" value={tab} onChange={setTab} options={[['overview', 'Overview'], ['classes', 'Classes'], ['students', 'Students'], ['low', 'Below threshold'], ['educators', 'Educator submission'], ['missing', 'Missing records'], ['dates', 'Date-wise']]} />
      <Toolbar>
        <DeptPick classes={classes} value={dept} onChange={setDept} />
        {(tab === 'students' || tab === 'low') && <Search value={find} onChange={setFind} label="Search student" />}
        {tab === 'dates' && <><label className="text-sm">From <input type="date" className={`${field} !mt-0 !w-auto`} value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label><label className="text-sm">To <input type="date" className={`${field} !mt-0 !w-auto`} value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label></>}
        <Spacer /><Exports name={`attendance ${tab}`} head={sets[tab][0]} rows={sets[tab][1]} />
      </Toolbar>
      {tab === 'overview' && <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="By department"><Columns data={groupAverage(scope, 'department', 'attendancePct')} unit="%" max={100} /></Panel>
        <Panel title="Weekly trend"><Trend data={attendanceTrend(scope)} unit="%" max={100} /></Panel>
      </div>}
      {tab === 'classes' && <DataTable rows={scope} columns={[['Class', (c) => <ClassLink c={c} />, (c) => c.title], ['Educator', who, who], ['Students', (c) => c.enrolled], ['Attendance', (c) => <Meter value={c.attendancePct} />, (c) => c.attendancePct]]} />}
      {tab === 'students' && <DataTable rows={studentRows(people)} keyOf={(x) => x.key} columns={studentColumns} />}
      {tab === 'low' && <DataTable rows={studentRows(low)} keyOf={(x) => x.key} empty={`No student is below ${threshold}%.`} columns={studentColumns} />}
      {tab === 'educators' && <DataTable rows={byEducator} keyOf={(x) => x.name} columns={[['Educator', (e) => e.name, (e) => e.name], ['Classes', (e) => e.classes], ['Sessions submitted', (e) => e.submitted], ['Not submitted', (e) => e.missing, (e) => e.missing], ['Status', (e) => (e.missing ? <Chip tone="warn">Pending</Chip> : <Chip tone="good">Up to date</Chip>)]]} />}
      {tab === 'missing' && <>
        <DataTable rows={missing} empty="Every past session has attendance." columns={[['Date', (x) => niceDate(x.date), (x) => x.date], ['Time', (x) => x.start], ['Class', (x) => <ClassLink c={x.cls} />], ['Educator', (x) => who(x.cls), (x) => who(x.cls)], ['Actions', (x) => <Button variant="light" disabled={!can || !x.cls.educator} onClick={() => act('Sent attendance reminder', `${who(x.cls)}: ${x.cls.subject}`, 'Notification', (d) => { d.notifications.unshift({ id: `n${Date.now()}`, at: new Date().toISOString(), title: 'Attendance reminder', to: who(x.cls), about: `${x.cls.title}, ${niceDate(x.date)}`, read: true }) }, 'Reminder recorded. Nothing is actually sent.')}>Remind</Button>]]} />
      </>}
      {tab === 'dates' && <DataTable rows={dated} empty="No attendance between these dates." columns={[['Date', (x) => niceDate(x.date), (x) => x.date], ['Class', (x) => <ClassLink c={x.cls} />], ['Educator', (x) => who(x.cls)], ['Present', (x) => <Meter value={x.share} />, (x) => x.share]]} />}
      <Intro>Attendance is marked by educators; this page only monitors it.</Intro>
    </>
  )
}

export function Assessments() {
  const { classes, exams, toEvaluate } = useInstitution()
  const [tab, setTab] = useState(query().get('tab') ?? 'Upcoming')
  const [dept, setDept] = useState('')
  const scope = exams.filter((e) => !dept || e.cls.department === dept)
  const list = tab === 'results' ? scope.filter((e) => e.status === 'Completed') : scope.filter((e) => e.status === tab)
  const sorted = [...list].sort((a, b) => (tab === 'Upcoming' ? a.start.localeCompare(b.start) : b.start.localeCompare(a.start)))
  const done = scope.filter((e) => e.status === 'Completed' && e.of)
  const waiting = toEvaluate.filter((x) => !dept || x.cls.department === dept)
  const base = [['Assessment', (e) => <span><b className="font-medium">{e.title}</b><span className="block text-xs text-night/50">{e.cls.title}</span></span>, (e) => e.title], ['Department', (e) => e.cls.department, (e) => e.cls.department], ['Date', (e) => <span className="whitespace-nowrap">{niceWhen(e.start)}</span>, (e) => e.start], ['Educator', (e) => who(e.cls)]]
  const extra = tab === 'Upcoming' ? [['Students', (e) => e.of]]
    : tab === 'results' ? [['Results', (e) => <Chip tone={e.results ? 'good' : 'warn'}>{e.results ? 'Published' : 'Not published'}</Chip>, (e) => Number(e.results)]]
      : [['Participation', (e) => `${e.sat} of ${e.of}`], ['To evaluate', (e) => e.pending, (e) => e.pending], ['Class average', (e) => <Meter value={e.average} tone="bg-rotation-3" />, (e) => e.average]]
  return (
    <>
      <Stats items={[['Upcoming', scope.filter((e) => e.status === 'Upcoming').length], ['Ongoing', scope.filter((e) => e.status === 'Ongoing').length], ['Participation', pct(average(done.map((e) => Math.round((e.sat / e.of) * 100))))], ['Awaiting evaluation', waiting.reduce((n, x) => n + x.count, 0)]]} />
      <Tabs label="Assessment view" value={tab} onChange={setTab} options={[['Upcoming', 'Upcoming'], ['Ongoing', 'Ongoing'], ['Completed', 'Completed'], ['schedule', 'By department'], ['pending', 'Pending evaluations'], ['results', 'Results status']]} />
      <Toolbar><DeptPick classes={classes} value={dept} onChange={setDept} /><Spacer />
        <Exports name="assessments" head={['Assessment', 'Class', 'Department', 'Start', 'Status', 'Sat', 'Students', 'Results published']} rows={scope.map((e) => [e.title, e.cls.title, e.cls.department, e.start, e.status, e.sat, e.of, e.results ? 'Yes' : 'No'])} />
      </Toolbar>
      {tab === 'pending' ? <DataTable rows={waiting} keyOf={(x) => x.cls.id} empty="Nothing is waiting for evaluation." columns={[['Class', (x) => <ClassLink c={x.cls} />], ['Educator', (x) => who(x.cls), (x) => who(x.cls)], ['Submissions waiting', (x) => x.count, (x) => x.count]]} />
        : tab === 'schedule' ? <div className="grid gap-4 md:grid-cols-2">{departments(scope.map((e) => e.cls)).map((d) => {
          const next = scope.filter((e) => e.cls.department === d && e.status !== 'Completed').sort((a, b) => a.start.localeCompare(b.start))
          return <Panel key={d} title={d}>{next.length ? <ul className="divide-y divide-night/8 text-sm">{next.map((e) => <li key={e.id} className="flex justify-between gap-3 py-2"><span>{e.title}</span><span className="shrink-0 text-night/50">{niceWhen(e.start)}</span></li>)}</ul> : <p className="text-sm text-night/55">Nothing scheduled.</p>}</Panel>
        })}</div>
          : <DataTable key={tab} rows={sorted} empty={`No ${tab === 'results' ? 'completed' : tab.toLowerCase()} assessments.`} columns={[...base, ...extra]} />}
      <Intro>Educators create and mark assessments in their own portal.</Intro>
    </>
  )
}

export function Grades() {
  const s = useAdmin()
  const { classes, students } = useInstitution()
  const [dept, setDept] = useState('')
  const scope = classes.filter((c) => c.status !== 'draft' && (!dept || c.department === dept))
  const people = students.filter((x) => x.performance != null && (!dept || x.department === dept))
  const results = scope.flatMap((c) => c.students.filter((x) => x.status === 'active').map((x) => total(c, x.id))).filter((v) => v != null)
  const passed = results.filter((v) => v >= s.settings.passMark).length
  const support = people.filter((x) => x.atRisk).sort((a, b) => a.performance - b.performance)
  const bySemester = [...s.history.performance, ['2026 odd', average(people.map((x) => x.performance))]].map(([name, value]) => ({ name, value }))
  const subjects = groupAverage(scope, 'subject', 'performance')
  const finished = scope.map((c) => ({ ...c, done: completion(c) })).filter((c) => c.done != null)
  return (
    <>
      <Toolbar><DeptPick classes={classes} value={dept} onChange={setDept} /><Spacer />
        <Exports name="class averages" head={['Class', 'Department', 'Programme', 'Average %', 'Completion %']} rows={finished.map((c) => [c.title, c.department, c.programme, c.performance ?? '', c.done])} />
      </Toolbar>
      <Stats items={[['Average result', pct(average(results))], ['Pass rate', pct(results.length ? Math.round((passed / results.length) * 100) : null)], ['Need support', support.length], ['Assessment completion', pct(average(finished.map((c) => c.done)))]]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="By department"><Columns data={groupAverage(scope, 'department', 'performance')} unit="%" max={100} /></Panel>
        <Panel title="By programme"><Columns data={groupAverage(scope, 'programme', 'performance')} unit="%" max={100} /></Panel>
        <Panel title="Pass and fail"><Donut data={[{ name: 'Passed', value: passed }, { name: 'Below pass mark', value: results.length - passed }]} /></Panel>
        <Panel title="Semester comparison"><Trend data={bySemester} unit="%" max={100} /><p className="text-xs text-night/45">Earlier semesters are sample history.</p></Panel>
        <Panel title="By subject" className="lg:col-span-2"><ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">{subjects.sort((a, b) => b.value - a.value).map((x) => <li key={x.name} className="flex items-center justify-between gap-3"><span>{x.name}</span><Meter value={x.value} tone="bg-rotation-3" /></li>)}</ul></Panel>
      </div>
      <h2 className="font-display text-lg font-semibold">Class averages and completion</h2>
      <DataTable rows={finished} size={8} columns={[['Class', (c) => <ClassLink c={c} />, (c) => c.title], ['Educator', who], ['Average', (c) => <Meter value={c.performance} tone="bg-rotation-3" />, (c) => c.performance], ['Completion', (c) => <Meter value={c.done} />, (c) => c.done]]} />
      <h2 className="font-display text-lg font-semibold">Students requiring academic support</h2>
      <DataTable rows={support} keyOf={(x) => x.key} size={8} empty="No student needs support right now." columns={[['Student', (x) => <Person name={x.name} sub={x.register} />, (x) => x.name], ['Department', (x) => x.department], ['Result', (x) => <Meter value={x.performance} tone="bg-rotation-2" />, (x) => x.performance], ['Attendance', (x) => <Meter value={x.attendancePct} />, (x) => x.attendancePct]]} />
      <Intro>Marks belong to educators. Administrators can read them here but not change them.</Intro>
    </>
  )
}

export function Curriculum() {
  const { classes } = useInstitution()
  const id = query().get('id')
  const [status, setStatus] = useState(query().get('status') ?? '')
  const [dept, setDept] = useState('')
  const [preview, setPreview] = useState(null)
  if (id) {
    const c = classes.find((x) => x.id === id)
    if (!c) return <Empty>That class was not found.</Empty>
    return (
      <>
        <a href="/admin/curriculum" className={`${link} inline-flex items-center gap-1.5`}><ArrowLeft size={15} aria-hidden />Curriculum monitoring</a>
        <Card><h2 className="font-display text-xl font-semibold">{c.title} <Status value={c.curriculumStatus} /></h2><p className="text-sm text-night/55">{who(c)} · {c.covered}% of course modules taught</p></Card>
        {c.doc ? <CurriculumView cls={c} doc={c.doc} /> : <Empty>The educator has not added a curriculum yet.</Empty>}
      </>
    )
  }
  const scope = classes.filter((c) => c.status !== 'archived' && (!dept || c.department === dept))
  const rows = scope.filter((c) => !status || (status === 'incomplete' ? c.curriculumStatus !== 'Published' : c.curriculumStatus === status))
  const count = (fn) => (c) => (c.doc ? fn(c.doc) : 0)
  const objectives = count((d) => d.objectives.length)
  const clos = count((d) => d.clos.length)
  const units = count((d) => d.units.length)
  const topics = count((d) => d.units.reduce((n, u) => n + u.topics.length, 0))
  const mapped = count((d) => Object.keys(d.map).length)
  const files = count((d) => (d.files ?? []).length)
  return (
    <>
      <Stats items={[['Published', scope.filter((c) => c.curriculumStatus === 'Published').length], ['Draft only', scope.filter((c) => c.curriculumStatus === 'Draft').length], ['Missing', scope.filter((c) => c.curriculumStatus === 'Missing').length], ['With CLO–PO mapping', scope.filter(mapped).length]]} />
      <Toolbar>
        <Pick label="Publication status" value={status} onChange={setStatus} options={[['', 'All statuses'], ['incomplete', 'Unpublished or missing'], ['Published', 'Published'], ['Draft', 'Draft'], ['Missing', 'Missing']]} />
        <DeptPick classes={classes} value={dept} onChange={setDept} /><Spacer />
        <Exports name="curriculum status" head={['Class', 'Educator', 'Status', 'Objectives', 'Outcomes', 'Units', 'Topics', 'CLOs mapped', 'Documents', 'Progress %']} rows={rows.map((c) => [c.title, who(c), c.curriculumStatus, objectives(c), clos(c), units(c), topics(c), mapped(c), files(c), c.covered])} />
      </Toolbar>
      <DataTable rows={rows} columns={[
        ['Class', (c) => <ClassLink c={c} />, (c) => c.title], ['Educator', who, who], ['Status', (c) => <Status value={c.curriculumStatus} />, (c) => c.curriculumStatus],
        ['Objectives', objectives], ['Outcomes', clos], ['Units / topics', (c) => `${units(c)} / ${topics(c)}`], ['CLO–PO', (c) => (mapped(c) ? `${mapped(c)} mapped` : '-')],
        ['Syllabus files', (c) => (files(c) ? <button type="button" className={link} onClick={() => setPreview(c)}>{files(c)} file{files(c) > 1 ? 's' : ''}</button> : 'None'), files],
        ['Progress', (c) => <Meter value={c.covered} />, (c) => c.covered], ['Actions', (c) => <a className={link} href={`/admin/curriculum?id=${c.id}`}>View</a>],
      ]} />
      {preview && <Drawer title={preview.subject} onClose={() => setPreview(null)}><ul className="space-y-1 text-sm">{preview.doc.files.map((f) => <li key={f.name}>{f.name} <span className="text-night/50">({f.category})</span></li>)}</ul><a className={`${link} mt-4 block`} href={`/admin/curriculum?id=${preview.id}`}>Open the curriculum to view documents</a></Drawer>}
    </>
  )
}
