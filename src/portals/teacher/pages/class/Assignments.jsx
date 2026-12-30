/* A class's assignments: the list, the step-by-step creator and the marking screens. */
import { Copy, Plus } from 'lucide-react'
import { useState } from 'react'
import { newAssignment } from '../../../../assignments/model'
import { Button, Card } from '../../../../components/portal/ui'
import Builder from '../../components/assignments/Builder'
import { draftKey, readDraft } from '../../components/assignments/draft'
import Submissions from '../../components/assignments/Submissions'
import { Bar, Chip, Empty, Pick, link, note } from '../../components/kit'
import { classTitle } from '../../lib/classes'
import { active, assignmentStatus, niceWhen } from '../../lib/grades'
import { confirm } from '../../services/notify'
import { uid, updateClass } from '../../services/teacherApi'

export const badge = { Draft: 'plain', Upcoming: 'warn', Active: 'good', Overdue: 'bad', Completed: 'good' }
export const assignmentStatuses = [['', 'All statuses'], ['Draft', 'Draft'], ['Upcoming', 'Scheduled'], ['Active', 'Active'], ['Overdue', 'Overdue'], ['Completed', 'Completed']]
export const stateName = (s) => (s === 'Upcoming' ? 'Scheduled' : s)
export const counts = (cls, a) => {
  const students = active(cls)
  const handed = students.filter((s) => a.work[s.id] && !a.work[s.id].returned).length
  return { handed, pending: students.length - handed, toMark: students.filter((s) => a.work[s.id] && !a.work[s.id].returned && a.work[s.id].marks == null).length, total: students.length }
}

export function saveAssignment(classId, value) {
  updateClass(classId, (c) => {
    const old = c.assignments.find((x) => x.id === value.id)
    if (!old) return c.assignments.unshift({ ...value, id: uid(), work: {}, drafts: {}, reminders: {}, ext: {} })
    /* what students have handed in is never overwritten by editing the settings */
    const { work, drafts, reminders, ext, ...settings } = value // eslint-disable-line no-unused-vars
    Object.assign(old, settings)
  }, `${value.id ? 'Saved' : value.published ? 'Created' : 'Saved draft of'} assignment ${value.title}`)
}

/* `start` opens the creator or one assignment straight away; `onLeave` goes back to where the teacher came from */
export default function Assignments({ cls, start, onLeave }) {
  const [view, setView] = useState(() => {
    if (start?.create) return { make: newAssignment(cls) }
    if (start?.resume) return { make: readDraft(cls.id) ?? newAssignment(cls) }
    if (start?.edit) return { make: cls.assignments.find((a) => a.id === start.edit) }
    const id = start?.item ?? new URLSearchParams(window.location.search).get('item')
    return id ? { id } : {}
  })
  const [filter, setFilter] = useState('')
  const back = () => (onLeave ? onLeave() : setView({}))
  const item = cls.assignments.find((a) => a.id === view.id)

  if (view.make) return <Builder cls={cls} initial={view.make} onClose={back} onSave={(value) => { if (!value.id) { try { localStorage.removeItem(draftKey(cls.id)) } catch { /* nothing kept */ } } saveAssignment(cls.id, value); back() }} />
  if (item) return <Submissions cls={cls} item={item} back={back} />

  const list = cls.assignments.filter((a) => !filter || assignmentStatus(cls, a) === filter)
  const kept = readDraft(cls.id)
  const edit = (a, fn, text) => updateClass(cls.id, (c) => fn(c.assignments.find((x) => x.id === a.id), c), text)
  return (
    <>
      <Bar>
        <div className="mr-auto"><Pick label="Status" value={filter} onChange={setFilter} options={assignmentStatuses} /></div>
        <Button onClick={() => setView({ make: newAssignment(cls) })}><Plus size={16} aria-hidden /> New assignment</Button>
      </Bar>
      {kept && (
        <Card className="mb-3 flex flex-wrap items-center justify-between gap-2 !py-3">
          <p className="text-sm">Unfinished assignment: <strong>{kept.title || 'Untitled'}</strong></p>
          <span className="flex gap-4"><button type="button" className={link} onClick={() => setView({ make: kept })}>Resume</button><button type="button" className={link} onClick={() => { localStorage.removeItem(draftKey(cls.id)); setView({}) }}>Discard</button></span>
        </Card>
      )}
      <ul className="space-y-3">
        {list.map((a) => {
          const state = assignmentStatus(cls, a)
          const n = counts(cls, a)
          return (
            <li key={a.id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><h3 className="font-semibold">{a.title}</h3><p className={note}>{a.kind}, due {niceWhen(a.due)}, {a.max} marks{state === 'Upcoming' && `, publishes ${niceWhen(a.publishAt)}`}</p></div>
                  <span className="flex flex-wrap gap-1"><Chip tone={badge[state]}>{stateName(state)}</Chip>{a.published && <><Chip>{n.handed} submitted, {n.pending} pending</Chip>{n.toMark > 0 && <Chip tone="warn">{n.toMark} to evaluate</Chip>}</>}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-4">
                  {a.published && <button type="button" className={link} onClick={() => setView({ id: a.id })}>Submissions</button>}
                  <button type="button" className={link} onClick={() => setView({ make: a })}>Edit</button>
                  <button type="button" className={link} onClick={() => edit(a, (x) => { x.published = !x.published; x.publishAt = '' }, `${a.published ? 'Unpublished' : 'Published'} ${a.title}`)}>{a.published ? 'Unpublish' : 'Publish'}</button>
                  <button type="button" className={link} onClick={() => edit(a, (x, c) => c.assignments.unshift({ ...structuredClone(x), id: uid(), title: `${x.title} (copy)`, published: false, publishAt: '', work: {}, drafts: {}, reminders: {}, ext: {} }), `Duplicated ${a.title}`)}><Copy size={13} className="mr-1 inline" aria-hidden />Duplicate</button>
                  <button type="button" className={link} onClick={async () => await confirm(`Delete “${a.title}” and its marks?`) && updateClass(cls.id, (c) => { c.assignments = c.assignments.filter((x) => x.id !== a.id) }, `Deleted assignment ${a.title}`)}>Delete</button>
                </div>
              </Card>
            </li>
          )
        })}
      </ul>
      {!list.length && <Empty>{cls.assignments.length ? 'No assignment has this status.' : `No assignments for ${classTitle(cls)} yet.`}</Empty>}
    </>
  )
}
