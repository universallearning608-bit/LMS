/* Classes as academic entities: create, configure, publish, archive and carry forward. Who is in them
   is handled in Student management; only counts are shown here. */
import { ArrowLeft, BookOpen, FolderOpen, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Tabs } from '../../../components/portal/ui'
import Panel from '../components/content/Panel'
import { Bar, Chip, Empty, FormDrawer, Pick, Search, Stats, link, note } from '../components/kit'
import ActionMenu from '../components/management/ActionMenu'
import ClassOverview from '../components/management/ClassOverview'
import WeeklyTimetable from '../components/weeklyTimetable'
import { classTitle, roomOf, scheduleText } from '../lib/classes'
import { archive, askArchive, hasRecords, restore, seatsLeft } from '../lib/enrolment'
import { active } from '../lib/grades'
import { csv, download, xlsx } from '../lib/office'
import { confirm, toast } from '../services/notify'
import { holdSuspended } from '../services/students'
import { update, updateClass, useData } from '../services/teacherApi'
import { tenant } from '../services/tenant'
import { classFields, educatorName, saveDetails } from './Classes'
import Content from './class/Content'
import Curriculum from './class/Curriculum'

/* upcoming: not yet open to students, or set for a later academic year */
const phase = (c) => (c.status === 'archived' ? 'archived' : c.status === 'draft' || c.academicYear > tenant.academicYear ? 'upcoming' : 'active')
const chip = (c) => (c.status === 'archived' ? ['Archived', 'plain'] : c.status === 'draft' ? ['Draft', 'warn'] : phase(c) === 'upcoming' ? ['Upcoming', 'warn'] : ['Active', 'good'])
const unique = (list) => [...new Set(list.filter(Boolean).map(String))].sort()
export default function ClassManagement() {
  const { classes, holidays } = useData()
  const [created] = useState(() => new URLSearchParams(window.location.search).get('created'))
  const fresh = classes.find((c) => c.id === created)
  const [tab, setTab] = useState(() => (fresh ? phase(fresh) : 'active'))
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [dept, setDept] = useState('')
  const [semester, setSemester] = useState('')
  const [panel, setPanel] = useState(null) // {type: 'edit'|'schedule'|'overview', id}
  const [course, setCourse] = useState(null) // {id, tab}: the class whose curriculum or content is being edited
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

  const go = (to) => { window.location.href = to }
  const edit = (c, tab = 'curriculum') => { setPanel(null); setCourse({ id: c.id, tab }); window.scrollTo(0, 0) }
  const show = (type, c) => { setPanel({ type, id: c.id }); window.scrollTo(0, 0) }

  const editing = classes.find((c) => c.id === course?.id)
  if (editing) return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setCourse(null)} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> All classes</button>
        <h2 className="font-display text-lg font-semibold">{classTitle(editing)}</h2>
      </div>
      <Tabs label="What to edit" value={course.tab} onChange={(tab) => setCourse({ ...course, tab })} options={[['curriculum', 'Curriculum and syllabus'], ['content', 'Class content']]} />
      {course.tab === 'curriculum'
        ? <Curriculum key={editing.id} cls={editing} open={(tab) => go(`/teacher/class?id=${editing.id}&tab=${tab}`)} />
        : <Content key={editing.id} cls={editing} />}
    </div>
  )

  return (
    <>
      <Stats items={[['Active classes', classes.filter((c) => phase(c) === 'active').length], ['Upcoming classes', classes.filter((c) => phase(c) === 'upcoming').length], ['Archived classes', classes.length - open.length], ['Enrolled students', open.reduce((n, c) => n + active(c).length, 0)], ['Seats available', open.reduce((n, c) => n + Math.max(0, seatsLeft(c)), 0)]]} />
      {fresh && (
        <Card className="mt-3">
          <p role="status" className="text-sm"><strong>{classTitle(fresh)}</strong> is created.</p>
          {fresh.selfEnrol && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-sm">Class code <strong className="ml-1 font-mono text-2xl tracking-widest">{fresh.joinCode}</strong></span>
              <Button variant="light" onClick={() => navigator.clipboard.writeText(fresh.joinCode).then(() => toast('Code copied'), () => toast('Copying is blocked here. Select the code instead.', 'bad'))}>Copy code</Button>
            </div>
          )}
          <p className={`mt-2 ${note}`}>{fresh.selfEnrol && (fresh.status === 'published' ? 'Students enter this code under Join a class. ' : 'The code works once you publish the class. ')}<a className={link} href={`/teacher/students?class=${fresh.id}`}>Joining options and students</a></p>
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
      {panel?.type === 'schedule' && picked && (
        <div className="mb-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">Teaching schedule, {classTitle(picked)}</p><button type="button" className={link} onClick={() => setPanel(null)}>Close</button></div>
          <WeeklyTimetable key={picked.id} cls={picked} />
        </div>
      )}

      {!shown.length ? <Empty>No {tab} classes match.</Empty> : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {shown.map((c) => {
            const [label, tone] = chip(c)
            const n = active(c).length
            const archived = c.status === 'archived'
            const facts = [['Term', c.academicYear, `Semester ${c.semester}`], ['Schedule and room', scheduleText(c) || 'Not set', roomOf(c)], ['Enrolled', `${n} of ${c.capacity}`, !archived && `${Math.max(0, seatsLeft(c))} seats free`]]
            return (
              <li key={c.id} className="flex flex-col rounded-3xl border border-night/8 bg-white p-4 sm:p-5">
                <div className="flex items-start gap-2">
                  <button type="button" className="mr-auto min-w-0 text-left" onClick={() => setPanel({ type: 'overview', id: c.id })}>
                    <span className="block font-semibold text-night">{classTitle(c)}</span>
                    <span className="text-xs text-night/50">{c.code}, section {c.section}, {educatorName(c)}</span>
                  </button>
                  <Chip tone={tone}>{label}</Chip>
                  <ActionMenu label={`Actions for ${classTitle(c)}`} items={archived ? [
                    ['Class overview', () => setPanel({ type: 'overview', id: c.id })],
                    ['Restore class', () => bringBack(c)],
                    ['Delete class', () => remove(c)],
                  ] : [
                    ['Class overview', () => setPanel({ type: 'overview', id: c.id })],
                    ['Edit class', () => show('edit', c)],
                    ['Teaching schedule', () => show('schedule', c)],
                    c.status === 'draft' && ['Publish to students', () => updateClass(c.id, (x) => { x.status = 'published' }, 'Class published')],
                    c.status === 'published' && ['Unpublish', () => updateClass(c.id, (x) => { x.status = 'draft' }, 'Class unpublished')],
                    ['Archive class', async () => await askArchive(c) && updateClass(c.id, archive, 'Class archived')],
                    ['Delete class', () => remove(c)],
                  ]} />
                </div>
                <dl className="my-4 grid grid-cols-3 gap-3 text-sm">
                  {facts.map(([name, value, extra]) => (
                    <div key={name}>
                      <dt className="text-xs text-night/45">{name}</dt>
                      <dd>{value}{extra && <span className="block text-xs text-night/50">{extra}</span>}</dd>
                    </div>
                  ))}
                </dl>
                {!archived && (
                  <div className="mt-auto flex flex-wrap gap-2 border-t border-night/8 pt-4">
                    <Button className="flex-1 whitespace-nowrap" aria-label={`Edit syllabus of ${classTitle(c)}`} onClick={() => edit(c)}><BookOpen size={16} aria-hidden /> Edit syllabus</Button>
                    <Button variant="light" className="flex-1 whitespace-nowrap" aria-label={`Edit content of ${classTitle(c)}`} onClick={() => edit(c, 'content')}><FolderOpen size={16} aria-hidden /> Edit content</Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <p className={`mt-3 ${note}`}>Upcoming means a draft students cannot see yet, or a later academic year. To add or move students, use <a className={link} href="/teacher/students">Student management</a>.</p>
      {panel?.type === 'overview' && picked && <ClassOverview cls={picked} status={chip(picked)[0]} onClose={() => setPanel(null)} />}
    </>
  )
}
