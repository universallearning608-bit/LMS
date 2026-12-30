/* Create or edit in four steps: details, instructions and materials, marks and submission, review.
   A new one is kept as a draft while you type. */
import { ArrowLeft, ArrowRight, Check, Plus, Trash2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, ring } from '../../../../components/portal/ui'
import Brief from '../../../../assignments/Brief'
import { FileList } from '../../../../assignments/Files'
import { FORMATS, KINDS, MATERIAL_ACCEPT, MODES, sizeText } from '../../../../assignments/model'
import { active, nowLocal } from '../../lib/grades'
import { classTitle } from '../../lib/classes'
import { toast } from '../../services/notify'
import { saveFile, uid } from '../../services/teacherApi'
import { Area, Label } from '../content/parts'
import NoteFields from '../content/NoteFields'
import { field, link, note } from '../kit'
import { draftKey } from './draft'

const STEPS = ['Details', 'Instructions and materials', 'Marks and submission', 'Review and publish']
const isUrl = (s) => /^https?:\/\/\S+\.\S+/i.test(s)
const whole = (v, min, max) => Number.isInteger(v) && v >= min && v <= max

function problem(a, step) {
  if (step === 0) return !a.title.trim() ? 'Add a title.' : !a.subject.trim() ? 'Add the subject.' : !a.brief.trim() ? 'Describe the assignment.' : ''
  if (step === 1) return !a.instructions.replace(/<(?!img|figure|span)[^>]*>|&nbsp;/g, '').trim() ? 'Write the instructions students should follow.' : a.links.some((l) => !isUrl(l.url)) ? 'Start each link with http:// or https://' : ''
  if (step === 2) {
    if (!(a.max >= 1 && a.max <= 1000)) return 'Total marks must be from 1 to 1000.'
    if (a.rubric.some((r) => !r.name.trim() || !(r.max > 0))) return 'Give every grading criterion a name and marks.'
    const sum = a.rubric.reduce((n, r) => n + r.max, 0)
    if (a.rubric.length && sum !== a.max) return `The criteria add up to ${sum}, not ${a.max}.`
    if (!a.due) return 'Set the deadline.'
    if (a.mode !== 'text' && !a.formats.length) return 'Pick at least one file format.'
    if (a.mode !== 'text' && !whole(a.maxMB, 1, 25)) return 'The largest file must be from 1 to 25 MB.'
    if (!whole(a.attempts, 1, 10)) return 'Attempts must be from 1 to 10.'
    if (a.group && !whole(a.groupSize, 2, 10)) return 'A group has 2 to 10 students.'
  }
  return ''
}

export default function Builder({ cls, initial, onSave, onClose }) {
  const [a, setA] = useState(initial)
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState(initial.id ? (!initial.published ? 'draft' : initial.publishAt > nowLocal() ? 'later' : 'now') : 'now')
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const handedIn = Object.keys(initial.work ?? {}).length > 0
  const set = (patch) => { setDirty(true); setA((x) => ({ ...x, ...patch })) }
  const row = (key, id, patch) => set({ [key]: a[key].map((x) => (x.id === id ? { ...x, ...patch } : x)) })

  useEffect(() => { window.scrollTo(0, 0) }, [step])
  useEffect(() => {
    if (initial.id || !dirty) return
    try { localStorage.setItem(draftKey(cls.id), JSON.stringify(a)) } catch { /* too large to keep: saving still works */ }
  }, [a, dirty, cls.id, initial.id])

  const addFiles = async (e) => {
    const list = [...e.target.files]
    e.target.value = ''
    const big = list.filter((f) => f.size > 25 * 1048576)
    if (big.length) toast(`${big[0].name} is larger than 25 MB.`, 'bad')
    setBusy(true)
    try {
      const stored = await Promise.all(list.filter((f) => !big.includes(f)).map(saveFile))
      setDirty(true)
      setA((x) => ({ ...x, refs: [...x.refs, ...stored] }))
    } catch { toast('This browser could not store the files.', 'bad') }
    setBusy(false)
  }

  const all = [0, 1, 2].map((i) => problem(a, i)).find(Boolean) ?? ''
  const timing = !handedIn && a.due <= nowLocal() ? 'The deadline is already past.' : mode === 'later' && (!a.publishAt || a.publishAt <= nowLocal() || a.publishAt >= a.due) ? 'Choose a publish time between now and the deadline.' : ''
  const stuck = step < 3 ? problem(a, step) : mode === 'draft' ? (a.title.trim() ? '' : 'Add a title.') : all || timing
  const finish = () => { if (!stuck) onSave({ ...a, title: a.title.trim(), published: mode !== 'draft', publishAt: mode === 'later' ? a.publishAt : '' }) }

  const check = (key, title, hint) => (
    <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-night" checked={a[key]} onChange={(e) => set({ [key]: e.target.checked })} /><span><span className="block font-medium">{title}</span><span className={note}>{hint}</span></span></label>
  )
  const number = (key, label, hint, min, max) => <Label text={label} hint={hint}><input type="number" min={min} max={max} value={a[key]} onChange={(e) => set({ [key]: Number(e.target.value) })} className={field} /></Label>
  const pill = 'cursor-pointer rounded-full border border-night/12 px-4 py-2 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink has-focus-visible:outline-2'

  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onClose} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> Back to assignments</button>
        {!initial.id && dirty && <p role="status" className={note}>Draft saved automatically</p>}
      </div>
      <div><h2 className="font-display text-xl font-semibold tracking-tight">{initial.id ? 'Edit assignment' : 'New assignment'}</h2><p className={note}>{classTitle(cls)}, {active(cls).length} students</p></div>

      <ol aria-label="Steps" className="grid gap-2 sm:grid-cols-4">
        {STEPS.map((name, i) => {
          const ok = i < step && !problem(a, i)
          return (
            <li key={name}>
              <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)} className={`flex h-full w-full items-center gap-2 rounded-2xl border border-night/10 bg-white px-3 py-2.5 text-left text-sm font-medium aria-[current]:border-night aria-[current]:bg-night aria-[current]:text-ink ${ring}`}>
                <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs ${i === step ? 'bg-mint text-night' : ok ? 'bg-success/40' : 'bg-night/8'}`}>{ok ? <Check size={13} aria-hidden /> : i + 1}</span>{name}
              </button>
            </li>
          )
        })}
      </ol>

      {step === 0 && (
        <Card className="space-y-4">
          <Label text="Assignment title"><input value={a.title} placeholder="AVL tree implementation" onChange={(e) => set({ title: e.target.value })} className={field} /></Label>
          <Label text="Subject"><input value={a.subject} onChange={(e) => set({ subject: e.target.value })} className={field} /></Label>
          <fieldset>
            <legend className="text-sm font-medium">Assignment type</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">{KINDS.map((k) => <label key={k} className={pill}><input type="radio" name="kind" className="sr-only" checked={a.kind === k} onChange={() => set({ kind: k })} />{k}</label>)}</div>
          </fieldset>
          <Label text="Topics or chapters covered" hint="Separate them with commas."><input value={a.topics} placeholder="Unit 2: AVL trees, rotations" onChange={(e) => set({ topics: e.target.value })} className={field} /></Label>
          <Label text="Description" hint="A short summary students see first."><Area rows={3} value={a.brief} onChange={(e) => set({ brief: e.target.value })} /></Label>
          <Label text="Objectives (optional)" hint="One per line."><Area rows={3} value={a.objectives} onChange={(e) => set({ objectives: e.target.value })} /></Label>
        </Card>
      )}

      {step === 1 && (
        <>
          <div>
            <p className="mb-1.5 text-sm font-medium">Instructions: exactly what students should do</p>
            <NoteFields cls={cls} item={{ id: a.id ?? 'new', html: a.instructions }} set={(p) => p.html != null && set({ instructions: p.html })} bare label="Instructions" />
          </div>
          <Card className="space-y-3">
            <h3 className="font-display text-base font-semibold">Reference files</h3>
            <FileList files={a.refs} onRemove={(f) => set({ refs: a.refs.filter((x) => x.fileId !== f.fileId) })} />
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-night/25 px-4 py-4 text-sm hover:bg-night/4 has-focus-visible:outline-2">
              <Upload size={18} aria-hidden className="text-night/50" />
              <span><span className="block font-semibold">{busy ? 'Adding files' : 'Add files'}</span><span className="block text-xs text-night/50">PDF, Word, PowerPoint, Excel, images and other references, up to 25 MB each</span></span>
              <input type="file" multiple accept={MATERIAL_ACCEPT} disabled={busy} onChange={addFiles} className="sr-only" />
            </label>
            <h3 className="pt-2 font-display text-base font-semibold">Supporting links</h3>
            {a.links.map((l, i) => (
              <div key={l.id} className="flex flex-wrap gap-2">
                <input aria-label={`Link ${i + 1} title`} placeholder="Title" value={l.title} onChange={(e) => row('links', l.id, { title: e.target.value })} className={`${field} !mt-0 !w-52`} />
                <input aria-label={`Link ${i + 1} address`} placeholder="https://" value={l.url} aria-invalid={l.url !== '' && !isUrl(l.url)} onChange={(e) => row('links', l.id, { url: e.target.value })} className={`${field} !mt-0 min-w-48 flex-1 !w-auto`} />
                <button type="button" aria-label={`Remove link ${i + 1}`} onClick={() => set({ links: a.links.filter((x) => x.id !== l.id) })} className={`grid size-11 place-items-center rounded-full hover:bg-night/6 ${ring}`}><Trash2 size={16} aria-hidden /></button>
              </div>
            ))}
            <Button variant="light" onClick={() => set({ links: [...a.links, { id: uid(), title: '', url: '' }] })}><Plus size={15} aria-hidden /> Add link</Button>
          </Card>
        </>
      )}

      {step === 2 && (
        <>
          <Card className="space-y-3">
            <h3 className="font-display text-base font-semibold">Marks and grading criteria</h3>
            <div className="max-w-40">{number('max', 'Total marks', '', 1, 1000)}</div>
            {a.rubric.map((r, i) => (
              <div key={r.id} className="flex gap-2">
                <input aria-label={`Criterion ${i + 1}`} placeholder="Criterion, such as Analysis" value={r.name} onChange={(e) => row('rubric', r.id, { name: e.target.value })} className={`${field} !mt-0`} />
                <input aria-label={`Criterion ${i + 1} marks`} type="number" min={1} value={r.max} onChange={(e) => row('rubric', r.id, { max: Number(e.target.value) })} className={`${field} !mt-0 !w-24`} />
                <button type="button" aria-label={`Remove criterion ${i + 1}`} onClick={() => set({ rubric: a.rubric.filter((x) => x.id !== r.id) })} className={`grid size-11 shrink-0 place-items-center rounded-full hover:bg-night/6 ${ring}`}><Trash2 size={16} aria-hidden /></button>
              </div>
            ))}
            <Button variant="light" onClick={() => set({ rubric: [...a.rubric, { id: uid(), name: '', max: Math.max(1, a.max - a.rubric.reduce((n, r) => n + r.max, 0)) }] })}><Plus size={15} aria-hidden /> Add criterion</Button>
          </Card>
          <Card className="grid gap-4 sm:grid-cols-2">
            <Label text="Deadline, date and time"><input type="datetime-local" value={a.due} onChange={(e) => set({ due: e.target.value })} className={field} /></Label>
            <Label text="Late submission"><select value={a.allowLate ? 'yes' : 'no'} onChange={(e) => set({ allowLate: e.target.value === 'yes' })} className={field}><option value="no">Not allowed</option><option value="yes">Allowed, marked as late</option></select></Label>
            <Label text="Students submit"><select value={a.mode} onChange={(e) => set({ mode: e.target.value })} className={field}>{MODES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Label>
            {number('attempts', 'Submission attempts', 'How many times a student can hand in.', 1, 10)}
            {a.mode !== 'text' && (
              <>
                {number('maxMB', 'Largest file, MB', 'Each file.', 1, 25)}
                <fieldset>
                  <legend className="text-sm font-medium">Permitted formats</legend>
                  <div className="mt-1.5 flex flex-wrap gap-2">{FORMATS.map(([id, name]) => <label key={id} className={pill}><input type="checkbox" className="sr-only" checked={a.formats.includes(id)} onChange={(e) => set({ formats: e.target.checked ? [...a.formats, id] : a.formats.filter((x) => x !== id) })} />{name}</label>)}</div>
                </fieldset>
              </>
            )}
          </Card>
          <Card className="space-y-4">
            <Label text="Individual or group"><select value={a.group ? 'group' : 'one'} disabled={handedIn} onChange={(e) => set({ group: e.target.value === 'group' })} className={`${field} !w-64`}><option value="one">Individual assignment</option><option value="group">Group assignment</option></select></Label>
            {a.group && <div className="max-w-64">{number('groupSize', 'Students in a group', 'Groups follow the class list in order. One member submits for all.', 2, 10)}</div>}
            {check('resubmit', 'Allow resubmission after feedback', 'Students can revise and hand in again once you publish marks, until the deadline rules close it.')}
            {check('plagiarism', 'Plagiarism check (optional)', 'Shows a similarity score on each submission. Simulated: no real checking service is connected.')}
          </Card>
        </>
      )}

      {step === 3 && (
        <>
          <Card className="space-y-4">
            <div><p className={note}>Preview as a student, {a.kind.toLowerCase()}, {a.subject}</p><h3 className="font-display text-lg font-semibold">{a.title || 'Untitled'}</h3></div>
            <Brief a={a} />
            {a.refs.length > 0 && <p className={note}>{a.refs.length} file{a.refs.length > 1 && 's'} attached, {sizeText(a.refs.reduce((n, f) => n + f.size, 0))}</p>}
          </Card>
          <Card className="space-y-4">
            <fieldset className="grid gap-2 sm:grid-cols-3">
              <legend className="sr-only">Publication</legend>
              {[['now', 'Publish now', 'Students see it straight away'], ['later', 'Schedule', 'Appears on a date you choose'], ['draft', 'Save as draft', 'Only you can see it']].map(([v, t, hint]) => (
                <label key={v} className="cursor-pointer rounded-2xl border border-night/12 px-4 py-3 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink has-focus-visible:outline-2"><input type="radio" name="when" className="sr-only" checked={mode === v} onChange={() => setMode(v)} /><span className="block font-semibold">{t}</span><span className="block text-xs opacity-65">{hint}</span></label>
              ))}
            </fieldset>
            {mode === 'later' && <Label text="Publish on"><input type="datetime-local" value={a.publishAt} onChange={(e) => set({ publishAt: e.target.value })} className={`${field} !w-64`} /></Label>}
          </Card>
        </>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {stuck && <p role="status" className="mr-auto text-sm font-medium text-[#a4452b]">{stuck}</p>}
        {step > 0 && <Button variant="light" onClick={() => setStep(step - 1)}><ArrowLeft size={15} aria-hidden /> Previous</Button>}
        {step < 3 ? <Button disabled={Boolean(stuck)} onClick={() => setStep(step + 1)}>Next <ArrowRight size={15} aria-hidden /></Button>
          : <Button disabled={Boolean(stuck)} onClick={finish}>{mode === 'draft' ? 'Save draft' : initial.id ? 'Save changes' : mode === 'later' ? 'Schedule assignment' : 'Publish assignment'}</Button>}
      </div>
    </div>
  )
}
