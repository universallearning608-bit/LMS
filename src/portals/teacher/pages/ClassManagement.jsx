/* Create, configure, archive and carry classes forward. Forms open in the page. */
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, Tabs } from '../../../components/portal/ui'
import Panel from '../components/content/Panel'
import { Bar, Chip, FormDrawer, Pick, Search, Stats, Table, link, note } from '../components/kit'
import ActionMenu from '../components/management/ActionMenu'
import ClassRecords from '../components/management/ClassRecords'
import { classTitle } from '../lib/classes'
import { archive, askArchive, hasRecords, nextYear, restore, seatsLeft, summary } from '../lib/enrolment'
import { active } from '../lib/grades'
import { csv, download, xlsx } from '../lib/office'
import { confirm, toast } from '../services/notify'
import { blankClass, fromTemplate, update, updateClass, useData } from '../services/teacherApi'
import { tenant } from '../services/tenant'
import { classFields } from './Classes'

const state = { draft: ['Draft', 'warn'], published: ['Published', 'good'], archived: ['Archived', 'plain'] }
const unique = (list) => [...new Set(list.filter(Boolean).map(String))].sort()
const detailsOf = (classes, cls) => Object.fromEntries(classFields(classes, cls.id).filter((f) => f.type !== 'heading').map((f) => [f.name, cls[f.name]]))

export default function ClassManagement() {
  const { classes } = useData()
  const [tab, setTab] = useState('open')
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [dept, setDept] = useState('')
  const [semester, setSemester] = useState('')
  const [panel, setPanel] = useState(null) // {type: 'new'|'edit'|'copy'|'records', cls?}

  const shown = classes.filter((c) => (tab === 'archived') === (c.status === 'archived') && (!term || c.academicYear === term) && (!dept || c.department === dept) && (!semester || String(c.semester) === semester)
    && `${classTitle(c)} ${c.code} ${c.programme} ${c.section}`.toLowerCase().includes(search.toLowerCase()))
  const rows = () => [['Class', 'Subject', 'Course code', 'Department', 'Programme', 'Academic year', 'Semester', 'Section', 'Enrolled', 'Capacity', 'Status'],
    ...shown.map((c) => [c.name, c.subject, c.code, c.department, c.programme, c.academicYear, String(c.semester), c.section, active(c).length, c.capacity, state[c.status][0]])]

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

  const add = (cls, text) => { update((s) => { s.classes.push(cls) }); toast(text) }
  const create = (details) => add(blankClass(details, classes.length), `${classTitle(details)} created. It is now in every class selector.`)
  const copy = ({ content, students, ...details }) => {
    const source = panel.cls
    const cls = blankClass(details, classes.length)
    if (content) fromTemplate(cls, source)
    cls.rules = { ...structuredClone(source.rules), released: false }
    cls.maxFileMB = source.maxFileMB
    cls.storageMB = source.storageMB
    if (students) cls.students = active(source).map((s) => ({ ...s, status: 'active' }))
    add(cls, `${classTitle(cls)} created for ${cls.academicYear}, semester ${cls.semester}`)
    setTab('open')
  }

  /* what the duplicate form starts with: the same class, one semester on */
  const later = (c) => {
    const newYear = Number(c.semester) % 2 === 0
    return { ...detailsOf(classes, c), semester: Math.min(12, Number(c.semester) + 1), academicYear: newYear ? nextYear(c.academicYear) : c.academicYear, content: true }
  }

  return (
    <>
      <Stats items={summary(classes)} />
      <div className="my-4"><Tabs label="Which classes" value={tab} onChange={(t) => { setTab(t); setPanel(null) }} options={[['open', 'Active classes'], ['archived', 'Archived and past']]} /></div>
      <Bar>
        <div className="mr-auto flex flex-wrap gap-2">
          <Search value={search} onChange={setSearch} label="Search classes" />
          <Pick label="Academic year" value={term} onChange={setTerm} options={[['', 'All years'], ...unique(classes.map((c) => c.academicYear)).map((v) => [v, v])]} />
          <Pick label="Department" value={dept} onChange={setDept} options={[['', 'All departments'], ...unique(classes.map((c) => c.department)).map((v) => [v, v])]} />
          <Pick label="Semester" value={semester} onChange={setSemester} options={[['', 'All semesters'], ...unique(classes.map((c) => c.semester)).map((v) => [v, `Semester ${v}`])]} />
        </div>
        <Button variant="light" disabled={!shown.length} onClick={() => download('Classes.xlsx', xlsx(rows()))}>Excel</Button>
        <Button variant="light" disabled={!shown.length} onClick={() => download('Classes.csv', csv(rows()))}>CSV</Button>
        <Button onClick={() => setPanel({ type: 'new' })}><Plus size={16} aria-hidden /> Create class</Button>
      </Bar>

      {panel?.type === 'new' && <FormDrawer wrap={Panel} key="new" title="Create a class or section" submit="Create class" initial={{ academicYear: tenant.academicYear, capacity: 60, expected: 60 }} fields={classFields(classes)} onClose={() => setPanel(null)} onSubmit={create} />}
      {panel?.type === 'edit' && <FormDrawer wrap={Panel} key={panel.cls.id} title={`Edit ${classTitle(panel.cls)}`} submit="Save" initial={panel.cls} fields={classFields(classes, panel.cls.id)} onClose={() => setPanel(null)} onSubmit={(v) => updateClass(panel.cls.id, (c) => Object.assign(c, v), 'Class details saved')} />}
      {panel?.type === 'copy' && (
        <FormDrawer wrap={Panel} key={`copy-${panel.cls.id}`} title={`Duplicate ${classTitle(panel.cls)}`} submit="Create the copy" initial={later(panel.cls)} onClose={() => setPanel(null)} onSubmit={copy}
          fields={[...classFields(classes),
            { type: 'heading', name: 'h-copy', label: 'What to carry over' },
            { name: 'content', label: 'Course materials, assignments and quizzes (as unpublished drafts)', type: 'checkbox' },
            { name: 'students', label: `The ${active(panel.cls).length} active students (no marks or attendance)`, type: 'checkbox' }]} />
      )}

      <Table
        head={['Class', 'Course code', 'Term', 'Students', 'Status', '']}
        empty={tab === 'archived' ? 'No archived classes match.' : 'No classes match.'}
        rows={shown.map((c) => {
          const [label, tone] = state[c.status]
          const n = active(c).length
          const roster = (extra = '') => { window.location.href = `/teacher/class?id=${c.id}&tab=students${extra}` }
          return {
            key: c.id,
            sort: [classTitle(c), c.code, `${c.academicYear} ${c.semester}`, n, label],
            cells: [
              <button type="button" className={`${link} !no-underline text-left`} onClick={() => setPanel({ type: 'records', cls: c })}><span className="block font-semibold text-night">{classTitle(c)}</span><span className="text-xs font-normal text-night/50">{c.department}, {c.programme}, section {c.section}</span></button>,
              c.code,
              <><span className="block">{c.academicYear}</span><span className="text-xs text-night/50">Semester {c.semester}</span></>,
              <><span className="block tabular-nums">{n} of {c.capacity}</span>{c.status !== 'archived' && <span className="text-xs text-night/50">{Math.max(0, seatsLeft(c))} seats free</span>}</>,
              <Chip tone={tone}>{label}</Chip>,
              <span className="flex justify-end"><ActionMenu label={`Actions for ${classTitle(c)}`} items={c.status === 'archived' ? [
                ['View records and roster', () => setPanel({ type: 'records', cls: c })],
                ['Restore class', () => updateClass(c.id, restore, 'Class restored')],
                ['Duplicate for next term', () => setPanel({ type: 'copy', cls: c })],
                ['Delete class', () => remove(c)],
              ] : [
                ['View roster and records', () => setPanel({ type: 'records', cls: c })],
                ['Manage enrolments', () => roster()],
                ['Add students', () => roster(seatsLeft(c) > 0 ? '&add=existing' : '')],
                ['Edit class', () => setPanel({ type: 'edit', cls: c })],
                c.status === 'draft' && ['Publish to students', () => updateClass(c.id, (x) => { x.status = 'published' }, 'Class published')],
                ['Duplicate for next term', () => setPanel({ type: 'copy', cls: c })],
                ['Archive class', async () => await askArchive(c) && updateClass(c.id, archive, 'Class archived')],
                ['Delete class', () => remove(c)],
              ]} /></span>,
            ],
          }
        })}
      />
      <p className={`mt-3 ${note}`}>Draft classes appear in your own selectors at once; students see a class after you publish it.</p>
      {panel?.type === 'records' && <ClassRecords cls={panel.cls} onClose={() => setPanel(null)} />}
    </>
  )
}
