/* One assignment after publishing: who has handed in, marking, reminders, publishing results and reports. */
import { ArrowLeft, Bell, Download } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../../components/portal/ui'
import Modal from '../../../../assignments/Modal'
import { TONE, downloadFile, dueFor, groupNumber, groupOf, isLate, isReleased, statusOf } from '../../../../assignments/model'
import { active, niceWhen, nowLocal } from '../../lib/grades'
import { csv, download } from '../../lib/office'
import { simulateSubmissions } from '../../services/demo'
import { updateClass } from '../../services/teacherApi'
import { Area } from '../content/parts'
import { Bar, Chip, Empty, FormDrawer, Pick, Search, Stats, Table, link, note } from '../kit'
import Evaluate from './Evaluate'

export const label = (a, w, sid) => (!w ? 'Not submitted' : w.returned ? 'Returned' : statusOf(a, w, sid))
const FILTERS = [['', 'Everyone'], ['in', 'Submitted'], ['out', 'Not submitted'], ['late', 'Late'], ['mark', 'To evaluate'], ['done', 'Evaluated'], ['back', 'Returned']]
const tests = {
  in: (a, w) => w && !w.returned, out: (a, w) => !w, late: (a, w, sid) => isLate(a, w, sid), mark: (a, w) => w && !w.returned && w.marks == null,
  done: (a, w) => w?.marks != null, back: (a, w) => Boolean(w?.returned),
}

export default function Submissions({ cls, item, back }) {
  const [openSid, setOpenSid] = useState(null)
  const [show, setShow] = useState('')
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState([])
  const [reminding, setReminding] = useState(null)
  const [extending, setExtending] = useState(null)
  const students = active(cls)
  const work = (s) => item.work[s.id]
  const handed = students.filter((s) => work(s) && !work(s).returned)
  const waiting = handed.filter((s) => work(s).marks == null)
  const missing = students.filter((s) => !work(s))
  const unpublished = students.filter((s) => work(s)?.marks != null && !isReleased(work(s)))
  const shown = students.filter((s) => (!show || tests[show](item, work(s), s.id)) && `${s.name} ${s.register}`.toLowerCase().includes(search.toLowerCase()))
  const chosen = picked.filter((id) => unpublished.some((s) => s.id === id))

  const change = (fn, text) => updateClass(cls.id, (c) => fn(c.assignments.find((x) => x.id === item.id)), text)
  const publish = (ids) => { change((a) => { for (const id of ids) a.work[id].released = true }, `Published marks of ${ids.length} student${ids.length > 1 ? 's' : ''} for ${item.title}`); setPicked([]) }

  const report = (kind) => {
    const rows = students.map((s) => {
      const w = work(s)
      const base = [s.name, s.register, ...(item.group ? [groupNumber(cls, item, s.id)] : []), label(item, w, s.id)]
      return kind === 'submissions'
        ? [...base, w?.at ?? '', w ? (isLate(item, w, s.id) ? 'Yes' : 'No') : '', w?.attempt ?? 0, (w?.files ?? []).map((f) => f.name).join('; '), ...(item.plagiarism ? [w?.similarity != null ? `${w.similarity}%` : ''] : [])]
        : [...base, ...item.rubric.map((r) => w?.scores?.[r.id] ?? ''), w?.marks ?? '', item.max, w?.feedback ?? '', isReleased(w) ? 'Yes' : 'No']
    })
    const base = ['Name', 'Register number', ...(item.group ? ['Group'] : []), 'Status']
    const head = kind === 'submissions' ? [...base, 'Submitted at', 'Late', 'Attempts used', 'Files', ...(item.plagiarism ? ['Similarity (simulated)'] : [])] : [...base, ...item.rubric.map((r) => r.name), 'Marks', 'Out of', 'Feedback', 'Published']
    download(`${item.title} ${kind} report.csv`, csv([head, ...rows]))
  }

  const at = shown.findIndex((s) => s.id === openSid)
  const student = students.find((s) => s.id === openSid)
  if (student && work(student)) {
    const next = (by) => { const list = shown.filter((s) => work(s)); const i = list.findIndex((s) => s.id === openSid); return list[i + by]?.id }
    return <Evaluate key={`${student.id}-${work(student).at}`} cls={cls} item={item} student={student} onBack={() => setOpenSid(null)} previous={at >= 0 && next(-1) ? () => setOpenSid(next(-1)) : null} next={at >= 0 && next(1) ? () => setOpenSid(next(1)) : null} />
  }

  return (
    <div className="space-y-4">
      <button type="button" onClick={back} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> All assignments</button>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="font-display text-xl font-semibold tracking-tight">{item.title}</h2><p className={note}>{item.kind}, due {niceWhen(item.due)}, {item.max} marks{item.group && `, groups of ${item.groupSize}`}</p></div>
        <div className="flex flex-wrap gap-2">
          <Button variant="light" onClick={() => report('submissions')}><Download size={15} aria-hidden /> Submission report</Button>
          <Button variant="light" onClick={() => report('grading')}><Download size={15} aria-hidden /> Grading report</Button>
        </div>
      </div>
      <Stats items={[['Submitted', `${handed.length} of ${students.length}`], ['Not submitted', missing.length], ['To evaluate', waiting.length], ['Marks published', students.filter((s) => isReleased(work(s))).length]]} />
      <Bar>
        <div className="mr-auto flex flex-wrap gap-2"><Search value={search} onChange={setSearch} label="Search students" /><Pick label="Show" value={show} onChange={setShow} options={FILTERS} /></div>
        {missing.length > 0 && <Button variant="light" onClick={() => simulateSubmissions(cls.id, item.id)}>Add sample submissions</Button>}
        <Button variant="light" disabled={!missing.length} onClick={() => setReminding({ ids: missing.map((s) => s.id), text: `Reminder: “${item.title}” is due ${niceWhen(item.due)}. Please submit your work.` })}><Bell size={15} aria-hidden /> Send reminders</Button>
        <Button variant="light" disabled={!chosen.length} onClick={() => publish(chosen)}>Publish selected{chosen.length > 0 && ` (${chosen.length})`}</Button>
        <Button disabled={!unpublished.length} onClick={() => publish(unpublished.map((s) => s.id))}>Publish all marked{unpublished.length > 0 && ` (${unpublished.length})`}</Button>
      </Bar>
      {!students.length ? <Empty>Add students to this class first.</Empty> : (
        <Table head={['', 'Student', 'Status', 'Submitted', 'Marks', '']} empty="No student matches." rows={shown.map((s) => {
          const w = work(s)
          const state = label(item, w, s.id)
          return {
            key: s.id,
            sort: [undefined, s.name, state, w?.at ?? '', w?.marks ?? -1],
            cells: [
              unpublished.includes(s) ? <input type="checkbox" className="size-4 accent-night" aria-label={`Select ${s.name}`} checked={picked.includes(s.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, s.id] : picked.filter((x) => x !== s.id))} /> : null,
              <><span className="block font-medium">{s.name}</span><span className="text-xs text-night/50">{s.register}{item.group && `, group ${groupNumber(cls, item, s.id)}`}</span></>,
              <span className="flex flex-wrap gap-1"><Chip tone={TONE[state] ?? (state === 'Returned' ? 'warn' : 'plain')}>{state}</Chip>{isLate(item, w, s.id) && state !== 'Late' && <Chip tone="bad">Late</Chip>}{item.ext?.[s.id] && <Chip>Extended</Chip>}{item.plagiarism && w?.similarity != null && <Chip tone={w.similarity > 20 ? 'warn' : 'plain'}>{w.similarity}% similar</Chip>}</span>,
              <span className="text-xs text-night/60">{w ? niceWhen(w.at) : item.reminders[s.id] ? `Reminded ${niceWhen(item.reminders[s.id])}` : '-'}</span>,
              w?.marks != null ? <span><strong>{w.marks}/{item.max}</strong>{isReleased(w) && <span className="block text-xs text-night/50">Published</span>}</span> : '-',
              <span className="flex justify-end gap-3">
                <button type="button" className={link} onClick={() => setExtending(s)}>Extend</button>
                {w && <>
                {w.files?.length > 0 && <button type="button" className={link} onClick={() => w.files.forEach(downloadFile)}>Download</button>}
                <button type="button" className={link} onClick={() => setOpenSid(s.id)}>{w.marks == null && !w.returned ? 'Evaluate' : 'Open'}</button>
                </>}
              </span>,
            ],
          }
        })} />
      )}

      {extending && <FormDrawer title={`Deadline for ${extending.name}`} submit="Save deadline" onClose={() => setExtending(null)}
        initial={{ due: dueFor(item, extending.id), reason: item.ext?.[extending.id]?.reason }}
        fields={[{ name: 'due', label: 'Their deadline', type: 'datetime-local', required: true, hint: `The class deadline is ${niceWhen(item.due)}. Setting it to that removes the extension.`, check: (v) => v < item.due && 'An extension cannot be earlier than the class deadline.' }, { name: 'reason', label: 'Reason', required: true }]}
        onSubmit={({ due, reason }) => updateClass(cls.id, (c) => {
          const x = c.assignments.find((y) => y.id === item.id)
          for (const id of groupOf(c, x, extending.id)) { x.ext ??= {}; if (due > x.due) x.ext[id] = { due, reason }; else delete x.ext[id] }
        }, `Deadline for ${extending.name} on ${item.title}: ${niceWhen(due)}`, `Deadline extension: ${reason}`)} />}
      {reminding && (
        <Modal title="Send reminders" onClose={() => setReminding(null)}>
          <p className={note}>To students who have not submitted. Nothing is really sent in this demo.</p>
          <ul className="my-3 max-h-52 space-y-1 overflow-y-auto">
            {missing.map((s) => <li key={s.id}><label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={reminding.ids.includes(s.id)} onChange={(e) => setReminding({ ...reminding, ids: e.target.checked ? [...reminding.ids, s.id] : reminding.ids.filter((x) => x !== s.id) })} />{s.name}</label></li>)}
          </ul>
          <Area rows={3} aria-label="Message" value={reminding.text} onChange={(e) => setReminding({ ...reminding, text: e.target.value })} />
          <Button className="mt-3 w-full" disabled={!reminding.ids.length || !reminding.text.trim()} onClick={() => { change((a) => { for (const id of reminding.ids) a.reminders[id] = nowLocal() }, `Reminder recorded for ${reminding.ids.length} student${reminding.ids.length > 1 ? 's' : ''} (simulated)`); setReminding(null) }}>Send reminder</Button>
        </Modal>
      )}
    </div>
  )
}
