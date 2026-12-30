/* Mark one submission: read and annotate the work, score it, then save, publish or return it. */
import { ArrowLeft, ArrowRight, Download, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Button, Card } from '../../../../components/portal/ui'
import { FileList } from '../../../../assignments/Files'
import Modal from '../../../../assignments/Modal'
import { TONE, daysLate, downloadFile, groupNumber, groupOf, isLate, isReleased, penaltyMarks, penaltyPercent, statusOf } from '../../../../assignments/model'
import { RubricGrader } from '../../../../components/grading/Rubric'
import { moderationFor, niceWhen, nowLocal } from '../../lib/grades'
import { updateClass } from '../../services/teacherApi'
import { Area, Label } from '../content/parts'
import { Chip, MarkInput, field, link, note } from '../kit'

export default function Evaluate({ cls, item, student, onBack, previous, next }) {
  const w = item.work[student.id]
  const [scores, setScores] = useState(w.scores ?? {})
  const [marks, setMarks] = useState(w.marks)
  const [feedback, setFeedback] = useState(w.feedback ?? '')
  const [returning, setReturning] = useState(null)
  const [reason, setReason] = useState('')
  const [together, setTogether] = useState(true)
  const members = groupOf(cls, item, student.id).filter((id) => item.work[id])
  const ids = item.group && together ? members : [student.id]
  const rubric = item.rubric.length > 0
  const total = rubric ? item.rubric.reduce((n, r) => n + (scores[r.id] ?? 0), 0) : marks
  const ready = rubric ? item.rubric.every((r) => scores[r.id] != null) : marks != null
  const state = w.returned ? 'Returned' : statusOf(item, w, student.id)

  const apply = (patch, text, to = ids, why) => updateClass(cls.id, (c) => {
    const all = c.assignments.find((x) => x.id === item.id).work
    for (const id of to) if (all[id]) Object.assign(all[id], structuredClone(patch))
  }, text, why)
  const save = (publish) => apply({ marks: total, scores: rubric ? scores : undefined, feedback: feedback.trim(), released: publish || Boolean(w.released), returned: null }, publish ? `Published ${student.name}’s marks for ${item.title}` : `Saved marks for ${student.name}`, ids, reason.trim() || undefined)
  /* a mark students have already seen needs a reason before it changes */
  const needsReason = isReleased(w) && total !== w.marks
  const off = penaltyMarks(item, w, student.id)
  const moderated = moderationFor(cls, item.id, student.id)
  const sendBack = () => {
    apply({ returned: { note: returning.trim(), at: nowLocal() }, marks: null, scores: undefined, feedback: feedback.trim(), released: false, reviewing: false }, `Returned ${item.title} to ${student.name} for correction`, ids, `Returned for correction: ${returning.trim()}`)
    setReturning(null)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onBack} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> All submissions</button>
        <span className="flex gap-2"><Button variant="light" disabled={!previous} onClick={previous}><ArrowLeft size={15} aria-hidden /> Previous</Button><Button variant="light" disabled={!next} onClick={next}>Next <ArrowRight size={15} aria-hidden /></Button></span>
      </div>
      <Card className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">{student.name}</h2>
          <p className={note}>{student.register}{item.group && `, group ${groupNumber(cls, item, student.id)}`}, {item.title}</p>
          <p className={note}>Submitted {niceWhen(w.at)}, attempt {w.attempt ?? 1}{w.ref && `, ${w.ref}`}</p>
        </div>
        <span className="flex flex-wrap gap-1"><Chip tone={TONE[state] ?? 'warn'}>{state}</Chip>{isLate(item, w, student.id) && <Chip tone="bad">{daysLate(item, w, student.id)} day{daysLate(item, w, student.id) > 1 && 's'} late</Chip>}{item.plagiarism && w.similarity != null && <Chip tone={w.similarity > 20 ? 'warn' : 'plain'}>{w.similarity}% similar (simulated)</Chip>}</span>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold">Submitted work</h3>
          {w.files?.length > 1 && <Button variant="light" onClick={() => w.files.forEach(downloadFile)}><Download size={15} aria-hidden /> Download all</Button>}
        </div>
        <FileList files={w.files ?? []} notes={w.annotations} onNotes={(fileId, list) => apply({ annotations: { ...w.annotations, [fileId]: list }, reviewing: true }, undefined, members)} />
        {w.text && <div><p className="mb-1 text-sm font-medium">Written response</p><p className="rounded-2xl bg-night/5 px-4 py-3 text-sm leading-6 whitespace-pre-wrap">{w.text}</p></div>}
        {!w.text && !w.files?.length && <p className={note}>Nothing was attached.</p>}
        {w.history?.length > 0 && (
          <details className="text-sm"><summary className="cursor-pointer font-medium">Earlier attempts ({w.history.length})</summary>
            <ul className="mt-2 space-y-3">{w.history.map((h, i) => (
              <li key={i} className="rounded-2xl border border-night/10 p-3">
                <p className={note}>Attempt {i + 1}, {niceWhen(h.at)}{h.marks != null && `, ${h.marks}/${item.max}`}{h.returned && `, returned: ${h.returned}`}</p>
                {h.feedback && <p className="my-1">{h.feedback}</p>}
                {h.text && <p className="my-1 whitespace-pre-wrap">{h.text}</p>}
                <FileList files={h.files ?? []} />
              </li>
            ))}</ul>
          </details>
        )}
      </Card>

      <Card className="space-y-4">
        <h3 className="font-display text-base font-semibold">Evaluation</h3>
        {w.returned && <p className="rounded-2xl bg-warning/20 px-4 py-3 text-sm">Returned for correction on {niceWhen(w.returned.at)}: {w.returned.note}</p>}
        {rubric ? <RubricGrader rubric={item.rubric} scores={scores} onScore={(id, v) => setScores((s) => ({ ...s, [id]: v }))} /> : <div className="flex items-center justify-between gap-3 text-sm"><span>Marks out of {item.max}</span><MarkInput live label="Marks" max={item.max} value={marks} onSave={setMarks} /></div>}
        {rubric && <p className="text-right text-sm font-semibold">Total {total}/{item.max}</p>}
        {ready && (off > 0 || moderated !== 0) && (
          <p className="rounded-2xl bg-night/5 px-4 py-3 text-sm">Marked {total}{off > 0 && `, late penalty −${off} (${penaltyPercent(item, w, student.id)}%)`}{moderated !== 0 && `, moderation ${moderated > 0 ? '+' : ''}${moderated}`}. <strong>Final {Math.round(Math.min(item.max, Math.max(0, total - off + moderated)) * 100) / 100}/{item.max}</strong></p>
        )}
        <Label text="Written feedback"><Area rows={4} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Label>
        {needsReason && <Label text="Reason for changing a published mark"><input value={reason} onChange={(e) => setReason(e.target.value)} className={field} /></Label>}
        {members.length > 1 && <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={together} onChange={(e) => setTogether(e.target.checked)} />Give the same marks and feedback to all {members.length} group members</label>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="light" className="mr-auto" onClick={() => setReturning('')}><RotateCcw size={15} aria-hidden /> Return for correction</Button>
          <Button variant="light" disabled={!ready || (needsReason && !reason.trim())} onClick={() => save(false)}>{isReleased(w) ? 'Update published marks' : 'Save marks'}</Button>
          {!isReleased(w) && <Button disabled={!ready} onClick={() => save(true)}>Save and publish</Button>}
        </div>
      </Card>

      {returning != null && (
        <Modal title="Return for correction" onClose={() => setReturning(null)}>
          <p className={note}>The student can submit again, even after the deadline. Any marks are cleared.</p>
          <textarea autoFocus rows={4} aria-label="What should be corrected" placeholder="What should be corrected?" value={returning} onChange={(e) => setReturning(e.target.value)} className={`${field} !h-auto py-3`} />
          <Button className="mt-3 w-full" disabled={!returning.trim()} onClick={sendBack}>Return to {item.group && together && members.length > 1 ? 'the group' : student.name}</Button>
        </Modal>
      )}
    </div>
  )
}
