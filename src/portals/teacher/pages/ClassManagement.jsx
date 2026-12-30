/* Classes as academic entities: create, configure, publish, archive and carry forward. Who is in them
   is handled in Student management; only counts are shown here. */
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Tabs } from '../../../components/portal/ui'
import Panel from '../components/content/Panel'
import { Bar, Chip, FormDrawer, Pick, Search, Stats, Table, link, note } from '../components/kit'
import ActionMenu from '../components/management/ActionMenu'
import ClassOverview from '../components/management/ClassOverview'
import WeeklyTimetable from '../components/weeklyTimetable'
import { classTitle, roomOf, scheduleText } from '../lib/classes'
import { archive, askArchive, hasRecords, nextYear, restore, seatsLeft } from '../lib/enrolment'
import { active } from '../lib/grades'
import { csv, download, xlsx } from '../lib/office'
import { confirm, toast } from '../services/notify'
import { holdSuspended } from '../services/students'
import { blankClass, fromTemplate, update, updateClass, useData } from '../services/teacherApi'
import { tenant } from '../services/tenant'
import { classFields, educatorName, saveDetails } from './Classes'

/* upcoming: not yet open to students, or set for a later academic year */
const phase = (c) => (c.status === 'archived' ? 'archived' : c.status === 'draft' || c.academicYear > tenant.academicYear ? 'upcoming' : 'active')
const chip = (c) => (c.status === 'archived' ? ['Archived', 'plain'] : c.status === 'draft' ? ['Draft', 'warn'] : phase(c) === 'upcoming' ? ['Upcoming', 'warn'] : ['Active', 'good'])
const unique = (list) => [...new Set(list.filter(Boolean).map(String))].sort()
const detailsOf = (classes, cls) => Object.fromEntries(classFields(classes, cls.id).filter((f) => f.type !== 'heading').map((f) => [f.name, cls[f.name]]))

export default function ClassManagement() {
  const { classes, holidays } = useData()
  const [created] = useState(() => new URLSearchParams(window.location.search).get('created'))
  const fresh = classes.find((c) => c.id === created)
  const [tab, setTab] = useState(() => (fresh ? phase(fresh) : 'active'))
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [dept, setDept] = useState('')
  const [semester, setSemester] = useState('')
  const [panel, setPanel] = useState(null) // {type: 'edit'|'copy'|'schedule'|'overview', id}
  const picked = classes.find((c) => c.id === panel?.id)
  const open = classes.filter((c) => c.status !== 'archived')

  const shown = classes.filter((c) => phase(c) === tab && (!term || c.academicYear === term) && (!dept || c.department === dept) && (!semester || String(c.semester) === semester)
    && `${classTitle(c)} ${c.code} ${c.programme} ${c.section} ${educatorName(c)} ${roomOf(c)}`.toLowerCase().includes(search.toLowerCase()))
  const rows = () => [['Class', 'Subject', 'Course code', 'Department', 'Programme', 'Academic year', 'Semester', 'Section', 'Educator', 'Schedule', 'Classroom', 'Enrolled', 'Capacity', 'Seats available', 'Status'],
    ...shown.map((c) => [c.name, c.subject, c.code, c.department, c.programme, c.academicYear, String(c.semester), c.section, educatorName(c), scheduleText(c), roomOf(c), active(c).length, c.capacity, Math.max(0, seatsLeft(c)), chip(c)[0]])]

  /* only a class with nothing on record can go for good; the others are archived */
  const remove = async (c) => {
    if (hasRecords(c)) {
      return await confirm(`${classTitle(c)} cannot be deleted`, 'It has students or academic records, which are kept for history. You can archive it instead: it leaves your selectors and can be restored.', c.status === 'archived' ? 'OK' : 'Archive instead')
        && c.status !== 'archived' && updateClass(c.id, archive, 'Class archived')
    }
    if (!(await confirm(`Delete ${classTitle(c)}?`, 'It has no students or records. This cannot be undone.', 'Delete class'))) return
    setPanel(null)
    update((s) => { s.classes = s.classes.filter((x) => x.id !== c.id) })
    toast(`${classTitle(c)} deleted`)
  }
  const bringBack = (c) => update((d) => {
    const x = d.classes.find((y) => y.id === c.id)
    restore(x)
    holdSuspended(d, x)
    x.log.unshift({ at: new Date().toISOString(), text: 'Class restored' })
    toast(`${classTitle(c)} restored`)
  })

  /* a new class record: never students, marks or attendance */
  const copy = ({ curriculum, materials, assignments, assessments, ...details }) => {
    const source = picked
    const cls = fromTemplate(blankClass(details, classes.length), source, { curriculum, materials, assignments, assessments })
    cls.maxFileMB = source.maxFileMB
    cls.storageMB = source.storageMB
    update((s) => { s.classes.push(cls) })
    toast(`${classTitle(cls)} created for ${cls.academicYear}, semester ${cls.semester}`)
    setTab(phase(cls))
  }
  /* what the duplicate form starts with: the same class, one semester on */
  const later = (c) => {
    const newYear = Number(c.semester) % 2 === 0
    return { ...detailsOf(classes, c), semester: Math.min(12, Number(c.semester) + 1), academicYear: newYear ? nextYear(c.academicYear) : c.academicYear, curriculum: true, materials: true, assignments: true, assessments: true }
  }

  const go = (to) => { window.location.href = to }
  const show = (type, c) => { setPanel({ type, id: c.id }); window.scrollTo(0, 0) }

  return (
    <>
      <Stats items={[['Active classes', classes.filter((c) => phase(c) === 'active').length], ['Upcoming classes', classes.filter((c) => phase(c) === 'upcoming').length], ['Archived classes', classes.length - open.length], ['Enrolled students', open.reduce((n, c) => n + active(c).length, 0)], ['Seats available', open.reduce((n, c) => n + Math.max(0, seatsLeft(c)), 0)]]} />
      {fresh && (
        <Card className="mt-3">
          <p role="status" className="text-sm"><strong>{classTitle(fresh)}</strong> is created. <a className={link} href={`/teacher/students?class=${fresh.id}`}>Add its students in Student management</a></p>
        </Card>
      )}
      <div className="my-4"><Tabs label="Which classes" value={tab} onChange={(t) => { setTab(t); setPanel(null) }} options={[['active', 'Active'], ['upcoming', 'Upcoming'], ['archived', 'Archived']]} /></div>
      <Bar>
        <div className="mr-auto flex flex-wrap gap-2">
          <Search value={search} onChange={setSearch} label="Search classes" />
          <Pick label="Academic year" value={term} onChange={setTerm} options={[['', 'All years'], ...unique(classes.map((c) => c.academicYear)).map((v) => [v, v])]} />
          <Pick label="Department" value={dept} onChange={setDept} options={[['', 'All departments'], ...unique(classes.map((c) => c.department)).map((v) => [v, v])]} />
          <Pick label="Semester" value={semester} onChange={setSemester} options={[['', 'All semesters'], ...unique(classes.map((c) => c.semester)).map((v) => [v, `Semester ${v}`])]} />
        </div>
        <Button variant="light" disabled={!shown.length} onClick={() => download('Classes.xlsx', xlsx(rows()))}>Excel</Button>
        <Button variant="light" disabled={!shown.length} onClick={() => download('Classes.csv', csv(rows()))}>CSV</Button>
        <Button onClick={() => go('/teacher/create-class')}><Plus size={16} aria-hidden /> Create class</Button>
      </Bar>

      {panel?.type === 'edit' && picked && <FormDrawer wrap={Panel} key={picked.id} title={`Edit ${classTitle(picked)}`} submit="Save" initial={{ ...picked, classroom: picked.classroom ?? roomOf(picked), educatorId: picked.educatorId ?? picked.facultyId }} fields={classFields(classes, picked.id)} onClose={() => setPanel(null)} onSubmit={(v) => updateClass(picked.id, (c) => saveDetails(c, v, holidays), 'Class details saved')} />}
      {panel?.type === 'copy' && picked && (
        <FormDrawer wrap={Panel} key={`copy-${picked.id}`} title={`Duplicate ${classTitle(picked)}`} submit="Create the copy" initial={later(picked)} onClose={() => setPanel(null)} onSubmit={copy}
          fields={[...classFields(classes),
            { type: 'heading', name: 'h-copy', label: 'What to carry forward' },
            { name: 'curriculum', label: 'Curriculum', type: 'checkbox' },
            { name: 'materials', label: 'Course materials', type: 'checkbox' },
            { name: 'assignments', label: 'Assignments', type: 'checkbox' },
            { name: 'assessments', label: 'Assessment templates (quizzes and exams)', type: 'checkbox' }]}>
          <p className={note}>Copied work starts unpublished. Students, marks, attendance and the schedule are never copied.</p>
        </FormDrawer>
      )}
      {panel?.type === 'schedule' && picked && (
        <div className="mb-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">Teaching schedule, {classTitle(picked)}</p><button type="button" className={link} onClick={() => setPanel(null)}>Close</button></div>
          <WeeklyTimetable key={picked.id} cls={picked} />
        </div>
      )}

      <Table
        head={['Class', 'Term', 'Schedule and room', 'Enrolled', 'Status', '']}
        empty={`No ${tab} classes match.`}
        rows={shown.map((c) => {
          const [label, tone] = chip(c)
          const n = active(c).length
          const copyIt = ['Duplicate for new semester', () => show('copy', c)]
          return {
            key: c.id,
            sort: [classTitle(c), `${c.academicYear} ${c.semester}`, scheduleText(c), n, label],
            cells: [
              <button type="button" className={`${link} !no-underline text-left`} onClick={() => setPanel({ type: 'overview', id: c.id })}><span className="block font-semibold text-night">{classTitle(c)}</span><span className="text-xs font-normal text-night/50">{c.code}, section {c.section}, {educatorName(c)}</span></button>,
              <><span className="block">{c.academicYear}</span><span className="text-xs text-night/50">Semester {c.semester}</span></>,
              <><span className="block">{scheduleText(c) || 'Not set'}</span><span className="text-xs text-night/50">{roomOf(c)}</span></>,
              <><span className="block whitespace-nowrap tabular-nums">{n} of {c.capacity}</span>{c.status !== 'archived' && <span className="text-xs whitespace-nowrap text-night/50">{Math.max(0, seatsLeft(c))} seats free</span>}</>,
              <Chip tone={tone}>{label}</Chip>,
              <span className="flex justify-end"><ActionMenu label={`Actions for ${classTitle(c)}`} items={c.status === 'archived' ? [
                ['Class overview', () => setPanel({ type: 'overview', id: c.id })],
                ['Restore class', () => bringBack(c)],
                copyIt,
                ['Delete class', () => remove(c)],
              ] : [
                ['Class overview', () => setPanel({ type: 'overview', id: c.id })],
                ['Edit class', () => show('edit', c)],
                ['Teaching schedule', () => show('schedule', c)],
                ['Curriculum', () => go(`/teacher/class?id=${c.id}&tab=curriculum`)],
                c.status === 'draft' && ['Publish to students', () => updateClass(c.id, (x) => { x.status = 'published' }, 'Class published')],
                c.status === 'published' && ['Unpublish', () => updateClass(c.id, (x) => { x.status = 'draft' }, 'Class unpublished')],
                copyIt,
                ['Archive class', async () => await askArchive(c) && updateClass(c.id, archive, 'Class archived')],
                ['Delete class', () => remove(c)],
              ]} /></span>,
            ],
          }
        })}
      />
      <p className={`mt-3 ${note}`}>Upcoming means a draft students cannot see yet, or a later academic year. To add or move students, use <a className={link} href="/teacher/students">Student management</a>.</p>
      {panel?.type === 'overview' && picked && <ClassOverview cls={picked} status={chip(picked)[0]} onClose={() => setPanel(null)} />}
    </>
  )
}
