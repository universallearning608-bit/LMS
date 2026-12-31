/* Writing and handing in: written response, files, draft and the confirm step. */
import { Upload } from 'lucide-react'
import { useState } from 'react'
import { FileList } from '../../../../assignments/Files'
import Modal from '../../../../assignments/Modal'
import { acceptOf, fileProblem, formatNames, graceEnd, groupOf, handIn } from '../../../../assignments/model'
import { field } from '../../../teacher/components/kit'
import { niceWhen, nowLocal } from '../../../teacher/lib/grades'
import { toast } from '../../../teacher/services/notify'
import { saveFile, updateClass } from '../../../teacher/services/teacherApi'
import { Button } from '../ui'

const Box = ({ title, children }) => <section aria-label={title} className="space-y-3 rounded-3xl border-2 border-night bg-white p-5 sm:p-6"><h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>{children}</section>

export default function Form({ row, onDone }) {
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
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-night/25 px-4 py-8 text-sm hover:bg-night/4 has-focus-visible:outline-2">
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
