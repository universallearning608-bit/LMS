import { ArrowUpRight, CircleCheck, FileText, Play, PlayCircle, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import CourseCard from '../components/CourseCard'
import { Button, Drawer, Tabs, ring } from '../components/ui'
import { assignments, courses, overall, percent, student } from '../data'

const groups = {
  Type: ['Core', 'Elective'],
  Progress: ['Not started', 'In progress', 'Completed'],
}
const stage = (c) => (c.done === 0 ? 'Not started' : c.done === c.total ? 'Completed' : 'In progress')

export default function Courses() {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState([])
  const [view, setView] = useState('mine')
  const [joined, setJoined] = useState([])
  const [open, setOpen] = useState(null)

  const list = courses.filter((c) => {
    if (view === 'mine' ? c.open && !joined.includes(c.id) : !c.open) return false
    const active = view === 'mine' ? picked : []
    const types = active.filter((p) => groups.Type.includes(p))
    const stages = active.filter((p) => groups.Progress.includes(p))
    return `${c.name} ${c.teacher} ${c.code}`.toLowerCase().includes(query.trim().toLowerCase())
      && (!types.length || types.includes(c.type)) && (!stages.length || stages.includes(stage(c)))
  })
  const toggle = (value) => setPicked((p) => (p.includes(value) ? p.filter((x) => x !== value) : [...p, value]))

  const taking = courses.filter((c) => !c.open || joined.includes(c.id))
  const electives = courses.filter((c) => c.open)
  const current = courses.find((c) => !c.open && c.done < c.total)
  const due = assignments.filter((a) => a.status === 'due')
  const tabs = [['mine', 'My courses', taking.length], ['open', 'Electives', electives.length]]
  const tile = `group flex flex-col justify-between gap-4 rounded-[28px] p-5 ${ring}`

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_12rem]">
        <section className="relative isolate flex flex-col overflow-hidden rounded-[28px] bg-night p-6 text-ink sm:col-span-2 lg:col-span-1">
          <div aria-hidden className="absolute -top-28 -right-16 -z-10 size-80 rounded-full bg-[radial-gradient(closest-side,rgb(111_240_189/0.4),transparent)]" />
          <p className="text-sm text-ink/60">Jump back in, {student.first}</p>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-balance">{current.next}</h2>
          <p className="mt-1 text-sm text-ink/60">{current.name} with {current.teacher}</p>
          <div className="mt-5 flex gap-1" role="img" aria-label={`${current.done} of ${current.total} modules done`}>
            {Array.from({ length: current.total }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < current.done ? 'bg-mint' : i === current.done ? 'bg-ink/70' : 'bg-ink/15'}`} />)}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => setOpen(current)} className="inline-flex h-11 items-center gap-2 rounded-full bg-mint px-6 text-sm font-semibold text-night hover:bg-aqua focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint">
              <Play size={15} fill="currentColor" aria-hidden /> Resume lesson
            </button>
            <p className="text-sm text-ink/60">Module {current.done + 1} of {current.total}</p>
          </div>
        </section>

        <a href="/student/attendance" className={`${tile} bg-mint text-night`}>
          <span className="flex items-start justify-between text-sm font-medium">Attendance <ArrowUpRight size={18} aria-hidden /></span>
          <span>
            <span className="block font-display text-5xl font-bold tracking-tighter tabular-nums">{overall}%</span>
            <span className="text-sm text-night/65">{overall >= 75 ? 'Above the 75% mark' : 'Below the 75% mark'}</span>
          </span>
        </a>
        <a href="/student/assignments" className={`${tile} border border-night/8 bg-white`}>
          <span className="flex items-start justify-between text-sm font-medium">Assignments due <ArrowUpRight size={18} aria-hidden /></span>
          <span>
            <span className="block font-display text-5xl font-bold tracking-tighter tabular-nums">{due.length}</span>
            <span className="line-clamp-2 text-sm text-night/55">Next: {due[0]?.title}</span>
          </span>
        </a>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Course list" value={view} onChange={setView} options={tabs.map(([key, text, count]) => [key, `${text} (${count})`])} />
        <label className="flex h-11 items-center gap-2.5 rounded-full border border-night/10 bg-white px-4 focus-within:border-night max-sm:w-full sm:w-72">
          <Search size={17} aria-hidden className="text-night/45" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search courses" aria-label="Search courses" className="w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
        </label>
      </div>

      {view === 'mine' && (
        <div role="group" aria-label="Filters" className="mt-3 flex flex-wrap gap-2">
          {['In progress', 'Completed', 'Core', 'Elective'].map((v) => (
            <button key={v} type="button" aria-pressed={picked.includes(v)} onClick={() => toggle(v)} className={`h-9 rounded-full border border-night/10 px-4 text-sm text-night/65 hover:border-night/40 aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>{v}</button>
          ))}
        </div>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => <CourseCard key={c.id} course={c} joined={joined.includes(c.id)} onEnrol={() => setJoined((j) => [...j, c.id])} onOpen={() => setOpen(c)} />)}
        {view === 'mine' && !query && !picked.length && (
          <button type="button" onClick={() => setView('open')} className={`flex min-h-72 flex-col items-center justify-center gap-3 rounded-[28px] border-2 border-dashed border-night/15 text-center hover:border-night/45 hover:bg-white ${ring}`}>
            <span className="grid size-12 place-items-center rounded-full bg-night text-mint"><Plus size={22} aria-hidden /></span>
            <span className="font-display text-lg font-semibold">Pick an elective</span>
            <span className="text-sm text-night/55">{electives.length} open this semester</span>
          </button>
        )}
        {!list.length && <p className="col-span-full py-10 text-center text-night/55">No courses match. Clear the search or filters.</p>}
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
      <p className="text-sm text-night/60">{course.teacher}, {course.code}. {percent(course)}% complete.</p>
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
            <span className={i < course.done ? 'text-night/55' : 'font-medium'}>{i === course.done ? course.next : `Module ${i + 1}`}</span>
          </li>
        ))}
      </ol>
    </Drawer>
  )
}
