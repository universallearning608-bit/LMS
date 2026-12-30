import { published } from '../../../announcements/model'
import { Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { Button, Tabs, ring, tones } from '../../../components/portal/ui'
import { Bar, Chip, Empty, FormDrawer, Pick, Search, note } from '../components/kit'
import { classTitle, years } from '../lib/classes'
import { active, assignmentStatus, examStatus, toMark } from '../lib/grades'
import { toast } from '../services/notify'
import { blankClass, fromTemplate, update, updateClass, useData } from '../services/teacherApi'
import { tenant } from '../services/tenant'
import { archive, askArchive, restore } from '../lib/enrolment'

const list = (items) => items.map((v) => [v, v])

/* What an academic class is. Days, times, rooms and links belong to the timetable, not here. */
export function classFields(classes, editingId) {
  const same = (a) => classes.find((c) => c.id !== editingId && c.code.toLowerCase() === a.code.trim().toLowerCase() && c.section.toLowerCase() === a.section.trim().toLowerCase() && c.year === a.year && String(c.semester) === String(a.semester) && c.programme === a.programme && c.academicYear === a.academicYear.trim())
  const enrolled = active(classes.find((c) => c.id === editingId) ?? { students: [] }).length
  return [
    { type: 'heading', name: 'h-academic', label: 'Academic information' },
    { name: 'name', label: 'Class name', required: true, hint: 'For example: CSE III Year – Section A' },
    { name: 'campus', label: 'Campus', type: 'select', options: list(tenant.campuses) },
    { name: 'department', label: 'Department', type: 'select', options: list(tenant.departments) },
    { name: 'programme', label: 'Programme or course', type: 'select', options: list(tenant.programmes) },
    { name: 'academicYear', label: 'Academic year', required: true },
    { name: 'year', label: 'Year, grade or standard', type: 'select', options: list(years) },
    { name: 'semester', label: 'Semester or term', type: 'number', min: 1, max: 12, required: true },
    { name: 'section', label: 'Section or division', required: true },
    { name: 'subject', label: 'Subject name', required: true },
    { name: 'code', label: 'Subject code', required: true, check: (v, all) => same(all) && 'You already have this subject for this section.' },
    { name: 'description', label: 'Class description', type: 'textarea' },
    { type: 'heading', name: 'h-students', label: 'Students' },
    { name: 'capacity', label: 'Maximum capacity', type: 'number', min: 1, max: 500, required: true, check: (v) => Number(v) < enrolled && `${enrolled} students are already enrolled.` },
    { name: 'expected', label: 'Expected strength', type: 'number', min: 1, max: 500, required: true, check: (v, all) => Number(v) > Number(all.capacity) && 'This is more than the maximum capacity.' },
  ]
}

export default function Classes() {
  const { classes } = useData()
  const query = new URLSearchParams(window.location.search)
  const [tab, setTab] = useState('open')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [term, setTerm] = useState(tenant.academicYear)
  const [sort, setSort] = useState('name')
  const [editing, setEditing] = useState(() => (query.has('new') ? {} : null))

  const students = (c) => active(c).length
  const sorters = { name: (a, b) => classTitle(a).localeCompare(classTitle(b)), students: (a, b) => students(b) - students(a), pending: (a, b) => toMark(b).length - toMark(a).length }
  const terms = [...new Set([tenant.academicYear, ...classes.map((c) => c.academicYear)])]
  const shown = classes
    .filter((c) => (tab === 'archived') === (c.status === 'archived') && (!term || c.academicYear === term) && (!status || c.status === status) && `${classTitle(c)} ${c.code} ${c.programme}`.toLowerCase().includes(search.toLowerCase()))
    .sort(sorters[sort])

  const save = ({ template, addStudents, ...details }) => {
    if (editing.id) return updateClass(editing.id, (c) => Object.assign(c, details), 'Class details saved')
    const cls = blankClass(details, classes.length)
    const source = classes.find((c) => c.id === template)
    if (source) fromTemplate(cls, source)
    update((s) => { s.classes.push(cls) })
    toast(`${classTitle(cls)} created`)
    window.location.href = `/teacher/class?id=${cls.id}${addStudents === 'later' ? '' : `&tab=students&add=${addStudents}`}`
  }

  return (
    <>
      <h2 className="mb-3 font-display text-lg font-semibold">My classes, academic year {term || 'all years'}</h2>
      <Bar>
        <div className="mr-auto"><Tabs label="Which classes" value={tab} onChange={(t) => { setTab(t); setStatus('') }} options={[['open', 'Current'], ['archived', 'Archived']]} /></div>
        <Search value={search} onChange={setSearch} label="Search classes" />
        <Pick label="Academic year" value={term} onChange={setTerm} options={[...terms.map((t) => [t, t]), ['', 'All years']]} />
        {tab === 'open' && <Pick label="Status" value={status} onChange={setStatus} options={[['', 'All statuses'], ['draft', 'Draft'], ['published', 'Published']]} />}
        <Pick label="Sort by" value={sort} onChange={setSort} options={[['name', 'Sort: name'], ['students', 'Sort: most students'], ['pending', 'Sort: most to mark']]} />
        <Button onClick={() => setEditing({})}><Plus size={16} aria-hidden /> Create class</Button>
      </Bar>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => {
          const pending = c.assignments.filter((a) => ['Active', 'Overdue'].includes(assignmentStatus(c, a))).length
          const coming = c.exams.filter((e) => ['Scheduled', 'Ongoing'].includes(examStatus(e))).length
          const post = published(c).sort((a, b) => b.at.localeCompare(a.at))[0]
          return (
            <li key={c.id} className={`flex flex-col rounded-3xl p-5 ${tones[c.tone]}`}>
              <a href={`/teacher/class?id=${c.id}`} className={`block ${ring}`}>
                <span className="flex items-center justify-between gap-2"><span className="text-sm text-night/60">{c.code}</span><Chip>{c.status[0].toUpperCase() + c.status.slice(1)}</Chip></span>
                <span className="mt-3 block font-display text-xl font-semibold tracking-tight">{c.subject}</span>
                <span className="block text-sm text-night/65">{c.name}</span>
              </a>
              <dl className="mt-4 flex-1 space-y-1.5 text-sm">
                <div><dt className="sr-only">Department and programme</dt><dd>{c.department}, {c.programme}</dd></div>
                <div><dt className="sr-only">Year, semester and section</dt><dd>{c.academicYear}, semester {c.semester}, section {c.section}</dd></div>
                <div className="flex items-center gap-1.5"><Users size={15} aria-hidden /><dd>{students(c)} enrolled of {c.capacity}</dd></div>
                <div><dt className="inline text-night/55">Pending assignments: </dt><dd className="inline">{pending}, {toMark(c).reduce((n, m) => n + m.count, 0)} to mark</dd></div>
                <div><dt className="inline text-night/55">Upcoming assessments: </dt><dd className="inline">{coming}</dd></div>
                <div className="truncate"><dt className="inline text-night/55">Latest announcement: </dt><dd className="inline">{post?.title ?? 'none'}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={`/teacher/class?id=${c.id}`} className={`rounded-full bg-night px-4 py-2 text-sm font-medium text-ink ${ring}`}>Manage class</a>
                <button type="button" onClick={() => setEditing(c)} className={`rounded-full bg-white px-4 py-2 text-sm font-medium ${ring}`}>Edit</button>
                <button type="button" onClick={async () => c.status === 'archived' ? updateClass(c.id, restore, 'Class restored') : await askArchive(c) && updateClass(c.id, archive, 'Class archived')} className={`rounded-full bg-white px-4 py-2 text-sm font-medium ${ring}`}>{c.status === 'archived' ? 'Restore' : 'Archive'}</button>
              </div>
            </li>
          )
        })}
      </ul>
      {!shown.length && <Empty>{classes.length ? 'No classes match.' : 'You have no classes yet. Create one to begin.'}</Empty>}
      <p className={`mt-4 ${note}`}>These are the classes you created at {tenant.name}. Your account is added by the college admin.</p>
      {editing && (
        <FormDrawer title={editing.id ? 'Edit class' : 'Create a class'} submit={editing.id ? 'Save' : 'Create class'} onClose={() => setEditing(null)} onSubmit={save}
          initial={editing.id ? editing : { academicYear: tenant.academicYear, capacity: 60, expected: 60 }}
          fields={editing.id ? classFields(classes, editing.id) : [...classFields(classes),
            { type: 'heading', name: 'h-start', label: 'Getting started' },
            { name: 'addStudents', label: 'Add students', type: 'select', options: [['later', 'Later'], ['import', 'Now: bulk import a file'], ['one', 'Now: one at a time'], ['existing', 'Now: choose existing students']] },
            { name: 'template', label: 'Course content', type: 'select', options: [['', 'Start empty'], ...classes.map((c) => [c.id, `Copy from ${classTitle(c)}`])], hint: 'A copy brings materials, assignments and quizzes, not students, sessions or marks.' }]} />
      )}
    </>
  )
}
