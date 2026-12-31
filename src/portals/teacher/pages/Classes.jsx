import { ArrowRight, BookOpen, CalendarClock, ClipboardCheck, Clock, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { Button, Tabs, ring } from '../../../components/portal/ui'
import { syncWeekly } from '../components/weeklyTimetable'
import CourseCover from '../../student/components/CourseCover'
import { Empty, Pick, Search, note } from '../components/kit'
import { classTitle, roomOf, scheduleText, years } from '../lib/classes'
import { active, assignmentStatus, examStatus, toMark } from '../lib/grades'
import { useData } from '../services/teacherApi'
import { educators, faculty, tenant } from '../services/tenant'

const list = (items) => items.map((v) => [v, v])

export const educatorOptions = [faculty, ...educators].map((e) => [e.id, e.name])
export const educatorName = (c) => educatorOptions.find(([id]) => id === (c.educatorId || c.facultyId))?.[1] ?? faculty.name

/* a new classroom moves the in-person periods that used the old one, and their future sessions */
export function saveDetails(c, details, holidays) {
  const from = c.classroom ?? ''
  Object.assign(c, details)
  if (!c.weekly || !details.classroom || details.classroom === from) return
  for (const slot of c.weekly) if (slot.delivery !== 'Online' && (!from || slot.room === from)) slot.room = details.classroom
  syncWeekly(c, holidays)
}

/* What an academic class is. Days and times are set in the teaching schedule, not here. */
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
    { type: 'heading', name: 'h-teaching', label: 'Teaching' },
    { name: 'classroom', label: 'Classroom', hint: 'For example: LH-204' },
    { name: 'educatorId', label: 'Assigned educator', type: 'select', options: educatorOptions },
    { type: 'heading', name: 'h-students', label: 'Seats' },
    { name: 'capacity', label: 'Maximum capacity', type: 'number', min: 1, max: 500, required: true, check: (v) => Number(v) < enrolled && `${enrolled} students are already enrolled.` },
    { name: 'expected', label: 'Expected strength', type: 'number', min: 1, max: 500, required: true, check: (v, all) => Number(v) > Number(all.capacity) && 'This is more than the maximum capacity.' },
  ]
}

const ART = ['tree', 'database', 'chip', 'globe', 'solids', 'browser', 'speech'] // keys of CourseCover colours

export default function Classes() {
  const { classes } = useData()
  const query = new URLSearchParams(window.location.search)
  const [tab, setTab] = useState('open')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [term, setTerm] = useState(tenant.academicYear)
  const [sort, setSort] = useState('name')
  if (query.has('new')) window.location.replace('/teacher/create-class')

  const students = (c) => active(c).length
  const sorters = { name: (a, b) => classTitle(a).localeCompare(classTitle(b)), students: (a, b) => students(b) - students(a), pending: (a, b) => toMark(b).length - toMark(a).length }
  const terms = [...new Set([tenant.academicYear, ...classes.map((c) => c.academicYear)])]
  const shown = classes
    .filter((c) => (tab === 'archived') === (c.status === 'archived') && (!term || c.academicYear === term) && (!status || c.status === status) && `${classTitle(c)} ${c.code} ${c.programme}`.toLowerCase().includes(search.toLowerCase()))
    .sort(sorters[sort])

  const create = () => { window.location.href = '/teacher/create-class' }

  const current = classes.filter((c) => c.status !== 'archived' && (!term || c.academicYear === term))
  const waiting = (c) => toMark(c).reduce((n, m) => n + m.count, 0)
  const comingUp = (c) => c.exams.filter((e) => ['Scheduled', 'Ongoing'].includes(examStatus(e))).length
  const sum = (of) => current.reduce((n, c) => n + of(c), 0)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Teaching load</h2>
          <p className="text-sm text-night/55">Academic year {term || 'all years'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Tabs label="Which classes" value={tab} onChange={(t) => { setTab(t); setStatus('') }} options={[['open', 'Current'], ['archived', 'Archived']]} />
          <Button className="h-11 !rounded-lg" onClick={create}><Plus size={16} aria-hidden /> Create class</Button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-night/8 bg-night/8 shadow-sm shadow-night/5 lg:grid-cols-4">
        {[['Current classes', current.length, BookOpen], ['Student enrolments', sum(students), Users], ['Submissions to mark', sum(waiting), ClipboardCheck], ['Upcoming assessments', sum(comingUp), CalendarClock]].map(([name, value, Icon]) => (
          <div key={name} className="flex items-center justify-between gap-3 bg-white px-5 py-4">
            <div className="flex flex-col-reverse"><dt className="text-xs font-medium text-night/55">{name}</dt><dd className="font-display text-3xl leading-tight font-bold tabular-nums">{value}</dd></div>
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-night text-mint max-sm:hidden"><Icon size={17} /></span>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-night/8 bg-white p-2 shadow-sm shadow-night/5 [&>input]:!max-w-none [&>input]:min-w-48 [&>input]:flex-1 [&>input]:!rounded-lg [&>select]:!rounded-lg">
        <Search value={search} onChange={setSearch} label="Search classes" />
        <Pick label="Academic year" value={term} onChange={setTerm} options={[...terms.map((t) => [t, t]), ['', 'All years']]} />
        {tab === 'open' && <Pick label="Status" value={status} onChange={setStatus} options={[['', 'All statuses'], ['draft', 'Draft'], ['published', 'Published']]} />}
        <Pick label="Sort by" value={sort} onChange={setSort} options={[['name', 'Sort: name'], ['students', 'Sort: most students'], ['pending', 'Sort: most to mark']]} />
      </div>

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((c) => {
          const pending = c.assignments.filter((a) => ['Active', 'Overdue'].includes(assignmentStatus(c, a))).length
          const marking = waiting(c)
          return (
            <li key={c.id} className="group flex flex-col overflow-hidden rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5 transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:shadow-night/12 motion-reduce:transform-none">
              <a href={`/teacher/class?id=${c.id}`} className={`relative block h-36 overflow-hidden ${ring}`}>
                <CourseCover name={ART[classes.indexOf(c) % ART.length]} className="absolute inset-0 !justify-items-end !rounded-none pr-3 transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none [&>svg]:!w-32 [&>svg]:opacity-30" />
                <span className="relative flex h-full flex-col justify-between p-4 text-white">
                  <span className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="rounded-md bg-white/20 px-2 py-1 tracking-wider">{c.code}</span>
                    <span className="flex items-center gap-1.5 rounded-md bg-white px-2 py-1 text-night"><span aria-hidden className={`size-1.5 rounded-full ${c.status === 'published' ? 'bg-mint-deep' : 'bg-rotation-1'}`} />{c.status[0].toUpperCase() + c.status.slice(1)}</span>
                  </span>
                  <span>
                    <span className="line-clamp-2 font-display text-lg leading-snug font-bold tracking-tight">{c.subject}</span>
                    <span className="block truncate text-xs text-white/80">{c.programme} · Semester {c.semester} · Section {c.section}</span>
                  </span>
                </span>
              </a>

              <div className="space-y-3 px-4 pt-4 pb-3">
                <p className="flex items-center gap-3">
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-night/5 text-night/70"><Clock size={16} /></span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{scheduleText(c) || 'No timetable yet'}</span>
                    <span className="block truncate text-xs text-night/55">{roomOf(c) || 'Room not set'}</span>
                  </span>
                </p>
                <div>
                  <p className="flex justify-between text-xs text-night/55"><span>Enrolment</span><span className="tabular-nums"><strong className="font-semibold text-night">{students(c)}</strong> of {c.capacity}</span></p>
                  <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-night/8"><span className="block h-full rounded-full bg-night" style={{ width: `${Math.min(100, (students(c) / (c.capacity || 1)) * 100)}%` }} /></span>
                </div>
                <p className="flex min-h-6 flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                  {marking > 0 && <span className="rounded-md bg-[color-mix(in_srgb,var(--color-rotation-1)_35%,white)] px-2 py-1">{marking} to mark</span>}
                  {pending > 0 && <span className="rounded-md bg-night/6 px-2 py-1">{pending} open {pending === 1 ? 'task' : 'tasks'}</span>}
                  {comingUp(c) > 0 && <span className="rounded-md bg-night/6 px-2 py-1">{comingUp(c)} {comingUp(c) === 1 ? 'assessment' : 'assessments'}</span>}
                  {!marking && !pending && !comingUp(c) && <span className="font-medium text-night/45">Nothing pending</span>}
                </p>
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-night/8 px-4 py-3">
                <a href={`/teacher/students?class=${c.id}`} className={`flex items-center gap-1.5 rounded-lg py-2 text-sm font-semibold text-night/60 hover:text-night ${ring}`}><Users size={15} aria-hidden /> Students</a>
                <a href={`/teacher/class?id=${c.id}`} className={`flex h-9 items-center gap-1.5 rounded-lg bg-night px-4 text-sm font-semibold text-ink ${ring}`}>Open class <ArrowRight size={15} aria-hidden className="transition-transform group-hover:translate-x-0.5" /></a>
              </div>
            </li>
          )
        })}
      </ul>
      {!shown.length && <Empty>{classes.length ? 'No classes match.' : 'You have no classes yet. Create one to begin.'}</Empty>}
      <p className={note}>These are the classes you created at {tenant.name}. Edit, archive or duplicate them in <a className="underline" href="/teacher/class-management">Class management</a>.</p>
    </div>
  )
}
