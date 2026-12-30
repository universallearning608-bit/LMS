import { CircleCheck, FileText, Library, Play, PlayCircle, Search } from 'lucide-react'
import { useState } from 'react'
import CourseCard from '../components/CourseCard'
import MyClasses from '../components/MyClasses'
import { Button, Drawer, Tabs } from '../components/ui'
import { courses, percent, student } from '../data'
import { useMyAttendance } from '../components/myAttendance'
import { useMyAssignments } from '../components/myAssignments'
import { facultyCourses } from '../services/facultyCourses'

const stages = [['all', 'All'], ['In progress', 'In progress'], ['Completed', 'Completed']]
const stage = (c) => (c.total && c.done === c.total ? 'Completed' : c.done === 0 ? 'Not started' : 'In progress')

export default function Courses() {
  const [query, setQuery] = useState('')
  const [show, setShow] = useState('all')
  const [open, setOpen] = useState(null)
  const [all] = useState(() => [...courses, ...facultyCourses()])

  const list = all.filter((c) => (show === 'all' || stage(c) === show)
    && `${c.name} ${c.teacher} ${c.code}`.toLowerCase().includes(query.trim().toLowerCase()))
  const current = all.find((c) => c.done < c.total)
  const { overall } = useMyAttendance()
  const due = useMyAssignments().filter((r) => r.todo)
  const tile = `min-w-0 flex-1 rounded-2xl px-3 py-2 sm:w-36 sm:flex-none focus-visible:outline-2 focus-visible:outline-mint`

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-between gap-x-4 text-sm text-night/55">
        <p>{student.programme}, {student.semester}, {student.section}</p>
        <p>{all.length} courses from your faculty, {all.reduce((n, c) => n + c.done, 0)} of {all.reduce((n, c) => n + c.total, 0)} modules done</p>
      </div>

      <MyClasses />

      <section aria-label="Continue learning" className="relative isolate flex min-h-22 flex-wrap items-center justify-between gap-x-6 gap-y-3 overflow-hidden rounded-3xl bg-night px-5 py-3 text-ink">
        <div aria-hidden className="absolute -top-32 -left-10 -z-10 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.3),transparent)]" />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div>
            <p className="text-xs font-medium text-mint">Jump back in, module {current.done + 1} of {current.total}</p>
            <h2 className="font-display text-xl font-bold tracking-tight">{current.next}</h2>
            <p className="text-xs text-ink/65">{current.name} with {current.teacher}</p>
          </div>
          <button type="button" onClick={() => setOpen(current)} className="inline-flex h-10 items-center gap-2 rounded-full bg-mint px-5 text-sm font-semibold text-night hover:bg-aqua focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint">
            <Play size={14} fill="currentColor" aria-hidden /> Resume
          </button>
        </div>
        <div className="flex gap-2 max-sm:w-full">
          <a href="/student/attendance" className={`${tile} bg-white/8 hover:bg-white/14`}>
            <span className="block text-[11px] text-ink/55">Attendance</span>
            <span className="block font-display text-lg leading-tight font-bold tabular-nums">{overall}%</span>
          </a>
          <a href="/student/assignments" className={`${tile} bg-white/8 hover:bg-white/14`}>
            <span className="block text-[11px] text-ink/55">Assignments due</span>
            <span className="block font-display text-lg leading-tight font-bold tabular-nums">{due.length}</span>
          </a>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <Tabs label="Filter courses" value={show} onChange={setShow} options={stages} />
        <label className="ml-auto flex h-11 items-center gap-2.5 rounded-full border border-night/8 bg-white px-4 focus-within:border-night max-sm:w-full sm:w-56">
          <Search size={16} aria-hidden className="text-night/45" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search courses" aria-label="Search courses" className="w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
        </label>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => <CourseCard key={c.id} course={c} current={c.id === current?.id} onOpen={() => setOpen(c)} />)}
        {!list.length && <p className="col-span-full py-10 text-center text-night/55">No courses match. Clear the search or filter.</p>}
      </div>

      {open && <CourseDetail course={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function CourseDetail({ course, onClose }) {
  const [note, setNote] = useState('')
  const soon = () => setNote('Files and videos are not connected in this demo.')
  const modules = Array.from({ length: course.total }, (_, i) => i)
  return (
    <Drawer title={course.name} onClose={onClose}>
      <p className="text-sm text-night/60">{course.teacher}, {course.code}. {course.total ? `${percent(course)}% complete.` : 'No modules published yet.'}</p>
      <a href={`/student/learn?code=${course.code}`} className="mt-4 flex h-11 items-center justify-center gap-2 rounded-full bg-night text-sm font-medium text-ink"><Library size={16} aria-hidden /> Notes, videos and activities</a>
      <h3 className="mt-5 mb-2 text-sm font-semibold">This week</h3>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="light" onClick={soon}><PlayCircle size={16} aria-hidden /> Recording</Button>
        <Button variant="light" onClick={soon}><FileText size={16} aria-hidden /> Notes</Button>
      </div>
      <p role="status" className="text-sm text-night/55 not-empty:mt-2">{note}</p>
      <h3 className="mt-5 mb-1 text-sm font-semibold">Modules</h3>
      <ol className="divide-y divide-night/8">
        {modules.map((i) => (
          <li key={i} className="flex items-center gap-3 py-3 text-sm">
            {i < course.done ? <CircleCheck size={18} className="text-mint-deep" aria-label="Done" /> : <span className="mx-0.5 size-3.5 rounded-full border-2 border-night/25" />}
            <span className={i < course.done ? 'text-night/55' : 'font-medium'}>{course.titles?.[i] ?? (i === course.done ? course.next : `Module ${i + 1}`)}</span>
          </li>
        ))}
      </ol>
    </Drawer>
  )
}
