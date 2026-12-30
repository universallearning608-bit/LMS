/* Every class's assignments in one place. A new one starts by choosing the class. */
import { ArrowLeft, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, ring } from '../../../components/portal/ui'
import { Bar, Chip, Empty, Pick, Search, Stats, Table, link, note } from '../components/kit'
import { classOption, classTitle } from '../lib/classes'
import { active, assignmentStatus, niceWhen } from '../lib/grades'
import { useData } from '../services/teacherApi'
import { readDraft } from '../components/assignments/draft'
import Assignments, { assignmentStatuses, badge, counts, stateName } from './class/Assignments'

export default function AssignmentsPage() {
  const data = useData()
  const classes = data.classes.filter((c) => c.status !== 'archived')
  const [classId, setClassId] = useState(() => new URLSearchParams(window.location.search).get('class') ?? '')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [picking, setPicking] = useState(false)
  const [open, setOpen] = useState(null) // {classId, start}

  const openClass = classes.find((c) => c.id === open?.classId)
  const go = (next) => { setOpen(next); setPicking(false); window.scrollTo(0, 0) }
  if (openClass) return <Assignments cls={openClass} start={open.start} onLeave={() => go(null)} />

  if (picking) return (
    <div className="space-y-3">
      <button type="button" onClick={() => setPicking(false)} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> Back to assignments</button>
      <div><h2 className="font-display text-xl font-semibold tracking-tight">Which class is this assignment for?</h2><p className={note}>Each class keeps its own assignments.</p></div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {classes.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => go({ classId: c.id, start: readDraft(c.id) ? { resume: true } : { create: true } })} className={`h-full w-full rounded-3xl border border-night/8 bg-white p-5 text-left hover:border-night/40 ${ring}`}>
              <span className="block font-semibold">{classTitle(c)}</span>
              <span className={`mt-1 flex items-center gap-1.5 ${note}`}><Users size={14} aria-hidden /> {active(c).length} students, {c.assignments.length} assignment{c.assignments.length === 1 ? '' : 's'}</span>
              {readDraft(c.id) && <span className="mt-2 inline-block"><Chip tone="warn">Unfinished draft</Chip></span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )

  const every = classes.filter((c) => !classId || c.id === classId).flatMap((c) => c.assignments.map((a) => ({ a, c, state: assignmentStatus(c, a), n: counts(c, a) })))
  const rows = every.filter((r) => (!status || r.state === status) && r.a.title.toLowerCase().includes(search.toLowerCase())).sort((x, y) => y.a.due.localeCompare(x.a.due))
  const published = every.filter((r) => r.a.published && r.state !== 'Upcoming')

  return (
    <div className="space-y-4">
      <Bar>
        <div className="mr-auto flex flex-wrap gap-2">
          <Search value={search} onChange={setSearch} label="Search assignments" />
          <Pick label="Class" value={classId} onChange={setClassId} options={[['', 'All classes'], ...classes.map(classOption)]} />
          <Pick label="Status" value={status} onChange={setStatus} options={assignmentStatuses} />
        </div>
        <Button disabled={!classes.length} onClick={() => setPicking(true)}><Plus size={16} aria-hidden /> New assignment</Button>
      </Bar>
      <Stats items={[['Active', every.filter((r) => r.state === 'Active').length], ['Submissions received', published.reduce((n, r) => n + r.n.handed, 0)], ['Still pending', published.reduce((n, r) => n + r.n.pending, 0)], ['To evaluate', published.reduce((n, r) => n + r.n.toMark, 0)]]} />
      {!classes.length ? <Empty>Create a class first.</Empty> : (
        <Card className="!border-0 !bg-transparent !p-0">
          <Table head={['Assignment', 'Class', 'Deadline', 'Submitted', 'Pending', 'Status', '']} empty="No assignment matches." rows={rows.map(({ a, c, state, n }) => ({
            key: c.id + a.id,
            sort: [a.title, c.subject, a.due, n.handed, n.pending, state],
            cells: [<><span className="block font-medium">{a.title}</span><span className="text-xs text-night/50">{a.kind}</span></>, classTitle(c), niceWhen(a.due), `${n.handed} of ${n.total}`, n.pending, <Chip tone={badge[state]}>{stateName(state)}</Chip>,
              <button type="button" className={link} onClick={() => go({ classId: c.id, start: a.published ? { item: a.id } : { edit: a.id } })}>{a.published ? 'Submissions' : 'Edit'}</button>],
          }))} />
        </Card>
      )}
    </div>
  )
}
