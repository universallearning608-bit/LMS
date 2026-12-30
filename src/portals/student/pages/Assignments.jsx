/* The student's assignments: read the task, download materials, save a draft, submit and see the result. */
import { ArrowLeft, CheckCircle2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import Brief from '../../../assignments/Brief'
import { FileList } from '../../../assignments/Files'
import Modal from '../../../assignments/Modal'
import { TONE, acceptOf, fileProblem, formatNames, graceEnd, groupNumber, groupOf, handIn, isLate, isReleased, penaltyMarks, penaltyPercent } from '../../../assignments/model'
import { RubricView } from '../../../components/grading/Rubric'
import { Chip, field } from '../../teacher/components/kit'
import { finalMark, gradeItems, moderationFor, niceWhen, nowLocal } from '../../teacher/lib/grades'
import { saveFile, updateClass } from '../../teacher/services/teacherApi'
import { useMyAssignments } from '../components/myAssignments'
import { useFresh } from '../services/badges'
import { educatorOf } from '../services/learning'
import { classTitle } from '../../teacher/lib/classes'
import { Button, ring, tones } from '../components/ui'
import { toast } from '../../teacher/services/notify'

const STATUSES = ['All', 'Pending', 'Submitted', 'Late', 'Under Evaluation', 'Evaluated']
const Box = ({ title, children }) => <section className="space-y-3 rounded-3xl border border-night/8 bg-white p-5">{title && <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>}{children}</section>

const finalOf = ({ c, a, sid }) => { const item = gradeItems(c).find((i) => i.id === a.id); return item ? finalMark(c, item, sid) : null }

const NewTag = () => <span className="rounded-full bg-rotation-2 px-2 py-0.5 text-[11px] font-bold text-night">New</span>
const day = (at) => new Date(at)

export default function Assignments() {
  const rows = useMyAssignments()
  const unseen = useFresh()['/assignments'].map((x) => x.id).join()
  /* the menu number clears on arrival; the assignments stay marked while the student is on this page */
  const [marked, setMarked] = useState(() => unseen.split(','))
  useEffect(() => { if (unseen) setMarked((m) => [...new Set([...m, ...unseen.split(',')])]) }, [unseen])
  const [openKey, setOpenKey] = useState(() => new URLSearchParams(window.location.search).get('item'))
  const [status, setStatus] = useState('All')
  const [classId, setClassId] = useState('')
  const row = rows.find((r) => r.key === openKey || r.a.id === openKey)
  const go = (key) => { setOpenKey(key); window.scrollTo(0, 0) }

  if (row) return <Detail key={row.key} row={row} back={() => go(null)} />

  const isNew = (r) => marked.includes(r.a.id)
  const classes = [...new Map(rows.map((r) => [r.c.id, r.c]))]
  const list = rows.filter((r) => (!classId || r.c.id === classId) && (status === 'All' || r.status === status))
  /* new first, then what still has to be handed in, then the rest; soonest deadline first within each */
  const rank = (r) => (isNew(r) ? 0 : r.todo ? 1 : 2)
  const groups = classes.map(([id, c]) => ({ id, c, rows: list.filter((r) => r.c.id === id).sort((a, b) => rank(a) - rank(b) || a.due.localeCompare(b.due)) }))
    .filter((g) => g.rows.length).sort((a, b) => rank(a.rows[0]) - rank(b.rows[0]) || a.rows[0].due.localeCompare(b.rows[0].due))
  const soon = new Date(Date.now() + 7 * 86400000)
  const totals = [['New', rows.filter(isNew).length], ['To submit', rows.filter((r) => r.todo).length], ['Due in 7 days', rows.filter((r) => r.todo && day(r.due) >= new Date() && day(r.due) <= soon).length], ['Evaluated', rows.filter((r) => r.status === 'Evaluated').length]]

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {totals.map(([name, n]) => (
          <div key={name} className={`flex flex-col-reverse rounded-3xl border p-4 ${name === 'New' && n ? 'border-rotation-2 bg-rotation-2/15' : 'border-night/8 bg-white'}`}>
            <dt className="text-sm text-night/55">{name}</dt>
            <dd className="font-display text-3xl font-semibold tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Status" className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-night/8 bg-white p-1">
          {STATUSES.map((s) => <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className={`h-9 shrink-0 rounded-full px-4 text-sm text-night/60 aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>{s} ({s === 'All' ? rows.length : rows.filter((r) => r.status === s).length})</button>)}
        </div>
        <select aria-label="Class" value={classId} onChange={(e) => setClassId(e.target.value)} className={`${field} !mt-0 !w-auto`}><option value="">All classes</option>{classes.map(([id, c]) => <option key={id} value={id}>{c.subject}</option>)}</select>
      </div>

      {groups.map((g) => {
        const teacher = educatorOf(g.c)
        const fresh = g.rows.filter(isNew).length
        return (
          <section key={g.id} aria-label={g.c.subject} className="overflow-hidden rounded-3xl border border-night/8 bg-white">
            <header className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${tones[g.c.tone]}`}>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold tracking-tight">{g.c.subject}</h2>
                <p className="text-xs text-night/60">{g.c.code}, {classTitle(g.c)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {fresh > 0 && <span className="rounded-full bg-night px-3 py-1 text-xs font-semibold text-ink">{fresh} new</span>}
                <p className="text-sm"><span className="block font-semibold">{teacher.name}</span><span className="block text-xs text-night/60">{teacher.designation ?? teacher.department}</span></p>
              </div>
            </header>
            <ul className="divide-y divide-night/8">
              {g.rows.map((r) => (
                <li key={r.key}>
                  <button type="button" onClick={() => go(r.key)} className={`flex w-full flex-wrap items-center gap-x-4 gap-y-2 border-l-4 px-4 py-3.5 text-left hover:bg-night/4 ${isNew(r) ? 'border-l-rotation-2 bg-rotation-2/8' : 'border-l-transparent'} ${ring}`}>
                    <span aria-hidden className="grid w-13 shrink-0 justify-items-center rounded-2xl bg-night/6 py-1.5 leading-none">
                      <span className="font-display text-lg font-bold tabular-nums">{day(r.due).getDate()}</span>
                      <span className="text-[11px] text-night/55">{day(r.due).toLocaleDateString('en-GB', { month: 'short' })}</span>
                    </span>
                    <span className="min-w-0 flex-1 basis-56">
                      <span className="flex flex-wrap items-center gap-2 font-semibold">{r.a.title}{isNew(r) && <NewTag />}</span>
                      <span className="block text-xs text-night/55">{r.a.kind}, {r.a.max} marks, given by {teacher.name}</span>
                      <span className="block text-xs text-night/55">Due {niceWhen(r.due)}{r.due !== r.a.due && ' (extended)'}{r.w && `, submitted ${niceWhen(r.w.at)}`}</span>
                    </span>
                    {r.w?.returned && <Chip tone="warn">Resubmission asked</Chip>}
                    {r.draft && !r.w && <Chip>Draft saved</Chip>}
                    {r.status === 'Pending' && r.reason && <Chip tone="bad">Closed</Chip>}
                    {r.status === 'Evaluated' && <span className="font-display text-lg font-bold tabular-nums">{finalOf(r)}/{r.a.max}</span>}
                    <Chip tone={TONE[r.status]}>{r.status}</Chip>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {!list.length && <Box><p className="text-sm text-night/60">{rows.length ? 'No assignment matches.' : 'No assignments have been set for you yet.'}</p></Box>}
    </div>
  )
}

function Detail({ row, back }) {
  const { c, a, sid, w, draft, status, reason } = row
  const [editing, setEditing] = useState(false)
  const [receipt, setReceipt] = useState(false)
  const released = isReleased(w)
  const members = a.group ? groupOf(c, a, sid).map((id) => c.students.find((s) => s.id === id)?.name) : []
  const writing = !reason && (!w || w.returned || editing || draft)
  const off = w && released ? penaltyMarks(a, w, sid) : 0
  const moderated = moderationFor(c, a.id, sid)

  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <button type="button" onClick={back} className={`inline-flex items-center gap-1.5 text-sm font-medium text-night/70 underline underline-offset-4 ${ring}`}><ArrowLeft size={15} aria-hidden /> All assignments</button>
      <Box>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h1 className="font-display text-xl font-bold tracking-tight">{a.title}</h1><p className="text-sm text-night/55">{c.subject}, {a.kind.toLowerCase()}</p></div>
          <Chip tone={TONE[status]}>{status}</Chip>
        </div>
        {members.length > 0 && <p className="rounded-2xl bg-mint/25 px-4 py-2.5 text-sm">Group {groupNumber(c, a, sid)}: {members.join(', ')}. One member submits for everyone.</p>}
        <Brief a={a} />
        {row.due !== a.due && <p className="rounded-2xl bg-sky/30 px-4 py-2.5 text-sm">Your deadline is extended to <strong>{niceWhen(row.due)}</strong>.</p>}
      </Box>

      {w?.returned && (
        <Box title="Returned for correction">
          <p className="rounded-2xl bg-warning/20 px-4 py-3 text-sm whitespace-pre-wrap">{w.returned.note}</p>
          {w.feedback && <p className="text-sm whitespace-pre-wrap">{w.feedback}</p>}
        </Box>
      )}

      {released && !w.returned && (
        <Box title="Result">
          <p className="font-display text-4xl font-bold tracking-tight tabular-nums">{finalOf(row)}<span className="text-lg text-night/40"> / {a.max}</span></p>
          {(off > 0 || moderated !== 0) && <p className="text-sm text-night/65">Marked {w.marks}{off > 0 && `, late penalty −${off} (${penaltyPercent(a, w, sid)}%)`}{moderated !== 0 && `, moderation ${moderated > 0 ? '+' : ''}${moderated}`}.</p>}
          {w.scores && a.rubric.length > 0 && <RubricView rubric={a.rubric} scores={w.scores} />}
          <div><h3 className="text-sm font-semibold">Teacher’s feedback</h3><p className="text-sm whitespace-pre-wrap text-night/75">{w.feedback || 'No written feedback.'}</p></div>
        </Box>
      )}

      {w && (
        <Box title="Your submission">
          <p className="flex items-center gap-2 text-sm font-medium"><CheckCircle2 size={18} aria-hidden className="text-mint-deep" /> {receipt ? 'Submission received' : 'Submitted'} {niceWhen(w.at)}{isLate(a, w, sid) && ' (late)'}</p>
          <p className="text-xs text-night/50">Attempt {w.attempt ?? 1} of {a.attempts}{w.ref && `, reference ${w.ref}`}{w.by && w.by !== sid && `, submitted by ${c.students.find((s) => s.id === w.by)?.name}`}</p>
          <FileList files={w.files ?? []} notes={released || w.returned ? w.annotations : {}} />
          {(released || w.returned) && Object.values(w.annotations ?? {}).some((n) => n.length) && <p className="text-xs text-night/55">Preview a file to see your teacher’s notes on it.</p>}
          {w.text && <p className="rounded-2xl bg-night/5 px-4 py-3 text-sm whitespace-pre-wrap">{w.text}</p>}
          {w.history?.length > 0 && (
            <details className="text-sm"><summary className="cursor-pointer font-medium">Earlier attempts ({w.history.length})</summary>
              <ul className="mt-2 space-y-2">{w.history.map((h, i) => <li key={i} className="rounded-2xl border border-night/10 p-3"><p className="text-night/55">Attempt {i + 1}, {niceWhen(h.at)}{h.returned && `, returned: ${h.returned}`}</p><FileList files={h.files ?? []} /></li>)}</ul>
            </details>
          )}
          {!writing && !reason && <Button variant="light" onClick={() => setEditing(true)}>Revise and resubmit</Button>}
        </Box>
      )}

      {writing && <Form row={row} onDone={() => { setEditing(false); setReceipt(true) }} />}
      {reason && <Box><p className="text-sm text-night/65">{reason}</p></Box>}
    </div>
  )
}

function Form({ row, onDone }) {
  const { c, a, sid, w, draft } = row
  const start = draft ?? (w ? { text: w.text ?? '', files: w.files ?? [] } : { text: '', files: [] })
  const [text, setText] = useState(start.text)
  const [files, setFiles] = useState(start.files)
  const [errors, setErrors] = useState([])
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)
  const [dirty, setDirty] = useState(false)
  const takesText = a.mode !== 'files'
  const takesFiles = a.mode !== 'text'
  const value = { text: takesText ? text.trim() : '', files: takesFiles ? files : [] }
  const ready = !busy && (value.text || value.files.length)
  const late = nowLocal() > graceEnd(a, sid)

  const save = (next) => updateClass(c.id, (cls) => { const x = cls.assignments.find((y) => y.id === a.id); x.drafts[groupOf(cls, x, sid)[0]] = { ...next, savedAt: nowLocal() } })
  const add = async (e) => {
    const chosen = [...e.target.files]
    e.target.value = ''
    const bad = chosen.map((f) => fileProblem(a, f)).filter(Boolean)
    setBusy(true)
    try {
      const stored = await Promise.all(chosen.filter((f) => !fileProblem(a, f)).map(saveFile))
      setFiles((list) => [...list, ...stored])
      if (stored.length) setDirty(true)
    } catch { bad.push('This browser could not store the files.') }
    setErrors(bad)
    setBusy(false)
  }
  const submit = () => {
    let accepted = false
    updateClass(c.id, (cls) => { accepted = handIn(cls, cls.assignments.find((y) => y.id === a.id), sid, value) })
    setAsking(false)
    if (!accepted) return toast('This can no longer be submitted. Check the attempt limit and the deadline.', 'bad')
    updateClass(c.id, () => {}, `Submitted “${a.title}”`)
    onDone()
  }

  return (
    <Box title={w ? 'Submit again' : 'Your work'}>
      {late && <p className="rounded-2xl bg-warning/20 px-4 py-2.5 text-sm">The deadline has passed. This will be marked as late.{a.penalty > 0 && ` Late penalty: ${a.penalty}% of the marks ${a.penaltyPer === 'day' ? 'for each day' : 'once'}.`}</p>}
      {takesText && <label className="block text-sm font-medium">Written response<textarea rows={8} value={text} onChange={(e) => { setText(e.target.value); setDirty(true) }} className={`${field} !h-auto py-3`} /></label>}
      {takesFiles && (
        <>
          <FileList files={files} onRemove={(f) => { setFiles(files.filter((x) => x.fileId !== f.fileId)); setDirty(true) }} />
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-night/25 px-4 py-4 text-sm hover:bg-night/4 has-focus-visible:outline-2">
            <Upload size={18} aria-hidden className="text-night/50" />
            <span><span className="block font-semibold">{busy ? 'Adding files' : 'Choose files'}</span><span className="block text-xs text-night/50">{formatNames(a)}, up to {a.maxMB} MB each</span></span>
            <input type="file" multiple accept={acceptOf(a)} disabled={busy} onChange={add} className="sr-only" />
          </label>
          {errors.map((m) => <p key={m} role="alert" className="text-xs font-medium text-[#a4452b]">{m}</p>)}
        </>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {draft && !dirty && <p role="status" className="mr-auto text-xs text-night/50">Draft saved {niceWhen(draft.savedAt)}</p>}
        <Button variant="light" disabled={busy || !dirty} onClick={() => { save({ text, files }); setDirty(false) }}>Save draft</Button>
        <Button disabled={!ready} onClick={() => setAsking(true)}>Submit assignment</Button>
      </div>
      {asking && (
        <Modal title="Submit this assignment?" onClose={() => setAsking(false)}>
          <p className="text-sm text-night/70">{value.files.length} file{value.files.length === 1 ? '' : 's'}{value.text && ' and a written response'} will be sent to your teacher. Attempts left after this: {Math.max(0, a.attempts - (w?.attempt ?? (w ? 1 : 0)) - 1)}.</p>
          <ul className="my-2 list-disc pl-5 text-sm">{value.files.map((f) => <li key={f.fileId}>{f.name}</li>)}</ul>
          <div className="mt-4 flex justify-end gap-2"><Button variant="light" onClick={() => setAsking(false)}>Keep working</Button><Button onClick={submit}>Yes, submit</Button></div>
        </Modal>
      )}
    </Box>
  )
}
