import { Archive, ArrowLeft, RotateCcw, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Button, Card } from '../../../components/portal/ui'
import { Chip, Empty, FormDrawer, link, Pick, Search, Stats } from '../../teacher/components/kit'
import { archive, restore } from '../../teacher/lib/enrolment'
import { attendance, niceDate, total } from '../../teacher/lib/grades'
import { confirm } from '../../teacher/services/notify'
import { DataTable, Exports, Facts, Meter, options, Panel, pct, query, Spacer, Status, Toolbar, unique } from '../components/kit'
import { act, changeClass, useCan, useInstitution } from '../services/store'

export default function Classes() {
  const id = query().get('id')
  return id ? <ClassDetail id={id} /> : <ClassList />
}

function ClassList() {
  const { classes } = useInstitution()
  const [find, setFind] = useState('')
  const [f, setF] = useState({ status: '', department: '', year: '', flag: query().get('flag') ?? '' })
  const set = (k) => (v) => setF({ ...f, [k]: v })
  const rows = classes.filter((c) => (!f.status || c.status === f.status) && (!f.department || c.department === f.department) && (!f.year || c.academicYear === f.year)
    && (!f.flag || (f.flag === 'empty' ? !c.enrolled : !c.educator))
    && `${c.title} ${c.code} ${c.educator?.name ?? ''} ${c.department} ${c.academicYear}`.toLowerCase().includes(find.trim().toLowerCase()))
  const open = classes.filter((c) => c.status === 'published' || c.status === 'draft')
  return (
    <>
      <Stats items={[['All classes', classes.length], ['Active', classes.filter((c) => c.status === 'published').length], ['Without students', open.filter((c) => !c.enrolled).length], ['Without an educator', open.filter((c) => !c.educator).length]]} />
      <Toolbar>
        <Search value={find} onChange={setFind} label="Search class, educator or department" />
        <Pick label="Status" value={f.status} onChange={set('status')} options={[['', 'All statuses'], ['published', 'Active'], ['draft', 'Draft'], ['completed', 'Completed'], ['archived', 'Archived']]} />
        <Pick label="Department" value={f.department} onChange={set('department')} options={options(unique(classes.map((c) => c.department)), 'All departments')} />
        <Pick label="Academic year" value={f.year} onChange={set('year')} options={options(unique(classes.map((c) => c.academicYear)), 'All years')} />
        <Pick label="Needs attention" value={f.flag} onChange={set('flag')} options={[['', 'All classes'], ['empty', 'No students'], ['noeducator', 'No educator']]} />
        <Spacer />
        <Exports name="classes" head={['Class', 'Code', 'Department', 'Educator', 'Status', 'Students', 'Capacity', 'Curriculum', 'Attendance %', 'Average %']} rows={rows.map((c) => [c.title, c.code, c.department, c.educator?.name ?? '', c.status, c.enrolled, c.capacity, c.curriculumStatus, c.attendancePct ?? '', c.performance ?? ''])} />
      </Toolbar>
      {rows.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((c) => (
          <Card key={c.id} className="flex flex-col">
            <div className="flex items-start justify-between gap-2"><p className="text-xs text-night/50">{c.code} · {c.academicYear}</p><Status value={c.status === 'published' ? 'active' : c.status} /></div>
            <h2 className="mt-1 font-display text-base leading-snug font-semibold"><a href={`/admin/classes?id=${c.id}`} className="hover:underline">{c.title}</a></h2>
            <p className="text-sm text-night/55">{c.educator?.name ?? <Chip tone="bad">No educator</Chip>} · {c.department}</p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-sm">
              <dt className="text-night/50">Students</dt><dd>{c.enrolled ? `${c.enrolled} of ${c.capacity}` : <Chip tone="warn">No students</Chip>}</dd>
              <dt className="text-night/50">Attendance</dt><dd><Meter value={c.attendancePct} /></dd>
              <dt className="text-night/50">Average</dt><dd><Meter value={c.performance} tone="bg-rotation-3" /></dd>
              <dt className="text-night/50">Curriculum</dt><dd><Status value={c.curriculumStatus} /></dd>
              <dt className="text-night/50">Created</dt><dd>{niceDate(c.createdAt)}</dd>
            </dl>
          </Card>
        ))}
      </div> : <Empty>No classes match these filters.</Empty>}
    </>
  )
}

function ClassDetail({ id }) {
  const { classes, educators } = useInstitution()
  const can = useCan('classes')
  const [assign, setAssign] = useState(false)
  const c = classes.find((x) => x.id === id)
  if (!c) return <Empty>That class was not found. <a className={link} href="/admin/classes">Back to class oversight</a></Empty>
  const students = c.students.filter((x) => x.status === 'active')
  const toggle = async () => {
    const back = c.status === 'archived'
    if (!back && !(await confirm(`Archive ${c.title}?`, 'The educator and students no longer see it as a current class. All records are kept and you can restore it.', 'Archive'))) return
    changeClass(c, back ? restore : archive)
    act(back ? 'Restored class' : 'Archived class', c.title, 'Class')
  }
  return (
    <>
      <a href="/admin/classes" className={`${link} inline-flex items-center gap-1.5`}><ArrowLeft size={15} aria-hidden />Class oversight</a>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="font-display text-xl font-semibold">{c.title}</h2><p className="text-sm text-night/55">{c.code} · {c.department} · {c.programme}</p></div>
          <Toolbar>
            {!c.educator && <Button disabled={!can} onClick={() => setAssign(true)}><UserPlus size={15} aria-hidden />Assign educator</Button>}
            <Button variant="light" disabled={!can} onClick={toggle}>{c.status === 'archived' ? <><RotateCcw size={15} aria-hidden />Restore</> : <><Archive size={15} aria-hidden />Archive class</>}</Button>
          </Toolbar>
        </div>
      </Card>
      <Stats items={[['Students', `${students.length}/${c.capacity}`], ['Attendance', pct(c.attendancePct)], ['Average result', pct(c.performance)], ['Curriculum covered', pct(c.covered)]]} />
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Class information"><Facts items={[['Educator', c.educator?.name ?? 'Not assigned'], ['Academic year', c.academicYear], ['Semester', c.semester], ['Section', c.section], ['Status', c.status], ['Created', niceDate(c.createdAt)]]} /></Panel>
        <Panel title="Teaching activity" href={`/admin/curriculum?id=${c.id}`} link="View curriculum"><Facts items={[['Curriculum', c.curriculumStatus], ['Sessions scheduled', c.sessions.length], ['Attendance not submitted', c.missingAttendance.length], ['Assignments', c.assignments.length], ['Quizzes and exams', c.exams.length], ['Course modules', c.modules.length]]} /></Panel>
      </div>
      <h2 className="font-display text-lg font-semibold">Students</h2>
      <DataTable rows={students} size={8} empty="The educator has not added students yet." columns={[
        ['Name', (x) => x.name, (x) => x.name], ['Student ID', (x) => x.register], ['Attendance', (x) => <Meter value={attendance(c, x.id).percent} />, (x) => attendance(c, x.id).percent], ['Result', (x) => <Meter value={total(c, x.id)} tone="bg-rotation-3" />, (x) => total(c, x.id)],
      ]} />
      {assign && <FormDrawer title="Assign educator" submit="Assign" onClose={() => setAssign(false)} fields={[{ name: 'who', label: 'Educator', type: 'select', options: educators.filter((e) => e.status === 'active').map((e) => [e.id, `${e.name}, ${e.department}`]) }]}
        onSubmit={({ who }) => { changeClass(c, (x) => { x.facultyId = who }); act('Assigned educator', `${educators.find((e) => e.id === who).name} to ${c.title}`, 'Class') }} />}
    </>
  )
}
