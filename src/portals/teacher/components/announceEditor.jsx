/* Class, then category, then the message, then a preview to confirm. */
import { ArrowLeft, Paperclip, Users } from 'lucide-react'
import { useState } from 'react'
import Modal from '../../../assignments/Modal'
import { FileList } from '../../../assignments/Files'
import { MATERIAL_ACCEPT } from '../../../assignments/model'
import { Preview } from '../../../announcements/View'
import { CATEGORIES, PRIORITIES, blank, plainText, statusOf, validLink } from '../../../announcements/model'
import { Button, Card, ring } from '../../../components/portal/ui'
import { uid } from '../../../content/model'
import { classTitle } from '../lib/classes'
import { active, niceWhen, nowLocal, today } from '../lib/grades'
import { saveFile, update, usedBytes } from '../services/teacherApi'
import { faculty } from '../services/tenant'
import { field, link, note } from './kit'
import NoteFields from './content/NoteFields'
import { Add, Label, Remove } from './content/parts'

const STEPS = ['Class', 'Category', 'Message', 'Preview and publish']
const tile = `rounded-2xl border border-night/12 bg-white p-4 text-left hover:border-night/45 aria-pressed:border-night aria-pressed:ring-1 aria-pressed:ring-night ${ring}`
const Error = ({ children }) => children && <p role="alert" className="mt-1 text-xs font-medium text-[#a4452b]">{children}</p>

export default function AnnouncementEditor({ classes, scope, editing, onClose }) {
  const [classId, setClassId] = useState(editing?.classId ?? scope ?? '')
  const [p, setP] = useState(() => (editing ? { ...blank(), ...editing.post, html: editing.post.html || `<p>${editing.post.body.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`, mode: statusOf(editing.post) === 'Scheduled' ? 'later' : 'now' } : blank()))
  const [step, setStep] = useState(editing ? 2 : scope ? 1 : 0)
  const [confirming, setConfirming] = useState(false)
  const [fileError, setFileError] = useState('')
  const cls = classes.find((c) => c.id === classId)
  const set = (patch) => setP((x) => ({ ...x, ...patch }))
  const live = editing && ['Published', 'Archived'].includes(statusOf(editing.post)) // already seen by students
  const later = !live && p.mode === 'later'

  const errors = {
    title: !p.title.trim() && 'Enter a title.',
    html: !plainText(p.html) && 'Write the message.',
    links: p.links.some((l) => !validLink(l.url)) && 'Each link must start with http:// or https://.',
    expires: p.expires && p.expires < (later ? p.publishAt.slice(0, 10) : p.date) && 'The expiry date cannot be before the announcement date.',
    publishAt: later && !(p.publishAt > nowLocal()) && 'Choose a date and time in the future.',
  }
  const valid = cls && p.category && !Object.values(errors).some(Boolean)

  const attach = async (list) => {
    setFileError('')
    const added = []
    let used = usedBytes(cls)
    for (const f of list) {
      const ext = `.${f.name.split('.').pop().toLowerCase()}`
      if (!MATERIAL_ACCEPT.split(',').includes(ext)) { setFileError(`${f.name}: this kind of file is not allowed.`); continue }
      if (f.size > cls.maxFileMB * 1048576) { setFileError(`${f.name}: the limit is ${cls.maxFileMB} MB.`); continue }
      used += f.size
      if (used > cls.storageMB * 1048576) { setFileError('This class does not have enough storage left.'); break }
      try { added.push(await saveFile(f)) } catch { setFileError('This browser could not store the file.') }
    }
    setP((x) => ({ ...x, attachments: [...x.attachments, ...added] }))
  }

  const save = (draft) => {
    const { mode, ...v } = p
    const now = nowLocal()
    const post = {
      pinned: false, views: {}, replies: [], locked: false, resolved: false, ...v, type: 'announcement', by: editing?.post.by ?? faculty.name,
      title: p.title.trim() || 'Untitled announcement', body: plainText(p.html), draft, archived: editing?.post.archived ?? false,
      at: live ? editing.post.at : now, publishAt: live ? editing.post.publishAt : mode === 'later' ? p.publishAt : '',
      date: later && p.publishAt ? p.publishAt.slice(0, 10) : p.date, ...(live && { edited: now }),
    }
    const verb = draft ? 'Saved draft' : live ? 'Updated' : later ? 'Scheduled' : 'Published'
    update((s) => {
      for (const c of s.classes) if (c.id !== classId) c.posts = c.posts.filter((x) => x.id !== post.id)
      const target = s.classes.find((c) => c.id === classId)
      const i = target.posts.findIndex((x) => x.id === post.id)
      if (i < 0) target.posts.push(post)
      else target.posts[i] = { ...target.posts[i], ...post }
    })
    onClose(`${verb}: ${post.title}`)
  }

  const count = cls ? active(cls).length : 0

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => onClose()} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> Announcements</button>
        <h2 className="font-display text-lg font-semibold">{editing ? 'Edit announcement' : 'New announcement'}</h2>
      </div>
      <ol className="flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <li key={label}><button type="button" disabled={i >= step} onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined} className={`rounded-full px-4 py-2 text-sm font-medium ${i === step ? 'bg-night text-ink' : 'bg-white text-night/55 enabled:hover:text-night'} ${ring}`}>{i + 1}. {label}</button></li>
        ))}
      </ol>

      {cls && step > 0 && <p className={note}>To <strong className="text-night">{classTitle(cls)}</strong>, {count} students{p.category && step > 1 && `. ${p.category}`}</p>}

      {step === 0 && (
        <>
          <p className={note}>{live ? 'A published announcement stays with its class.' : 'Which class is this for? Only its enrolled students will see it.'}</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((c) => (
              <li key={c.id}>
                <button type="button" disabled={live && c.id !== classId} aria-pressed={c.id === classId} onClick={() => { setClassId(c.id); setStep(p.category ? 2 : 1) }} className={`${tile} h-full w-full disabled:opacity-40`}>
                  <span className="block font-semibold">{classTitle(c)}</span>
                  <span className={`mt-1 flex items-center gap-1.5 ${note}`}><Users size={14} aria-hidden /> {active(c).length} students</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {step === 1 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => (
            <li key={c}><button type="button" aria-pressed={p.category === c} onClick={() => { set({ category: c, ...(c === 'Urgent Announcements' && { priority: 'Urgent' }) }); setStep(2) }} className={`${tile} h-full w-full text-sm font-semibold`}>{c}</button></li>
          ))}
        </ul>
      )}

      {step === 2 && (
        <Card className="space-y-5">
          <Label text="Title"><input value={p.title} maxLength={120} onChange={(e) => set({ title: e.target.value })} className={field} placeholder="Say what this is about" /></Label>
          <div><p className="mb-1.5 text-sm font-medium">Message</p><NoteFields cls={cls} item={p} set={set} bare label="Message" /></div>
          <fieldset><legend className="mb-1.5 text-sm font-medium">Priority</legend>
            <div className="flex flex-wrap gap-2">{PRIORITIES.map((x) => <button key={x} type="button" aria-pressed={p.priority === x} onClick={() => set({ priority: x })} className={`rounded-full border border-night/12 px-4 py-2 text-sm font-semibold aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>{x}</button>)}</div>
          </fieldset>
          <div className="space-y-2">
            <p className="text-sm font-medium">Attachments (optional)</p>
            <FileList files={p.attachments} onRemove={(f) => set({ attachments: p.attachments.filter((x) => x.fileId !== f.fileId) })} />
            <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-night/25 px-4 py-2 text-sm font-medium focus-within:border-night hover:border-night/50`}><Paperclip size={14} aria-hidden /> Add PDFs, images or documents
              <input type="file" multiple accept={MATERIAL_ACCEPT} className="sr-only" onChange={(e) => { attach([...e.target.files]); e.target.value = '' }} />
            </label>
            <Error>{fileError}</Error>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Links (optional)</p>
            {p.links.map((l, i) => {
              const patch = (v) => set({ links: p.links.map((x) => (x.id === l.id ? { ...x, ...v } : x)) })
              return (
                <div key={l.id} className="flex flex-wrap items-center gap-2">
                  <input aria-label={`Link ${i + 1} address`} placeholder="https://" value={l.url} onChange={(e) => patch({ url: e.target.value.trim() })} className={`${field} !mt-0 min-w-48 flex-[2]`} />
                  <input aria-label={`Link ${i + 1} label`} placeholder="Label" value={l.label} onChange={(e) => patch({ label: e.target.value })} className={`${field} !mt-0 min-w-32 flex-1`} />
                  <Remove label={`Remove link ${i + 1}`} onClick={() => set({ links: p.links.filter((x) => x.id !== l.id) })} />
                </div>
              )
            })}
            <Add onClick={() => set({ links: [...p.links, { id: uid(), url: '', label: '' }] })}>Add a link</Add>
            <Error>{p.links.some((l) => l.url) && errors.links}</Error>
          </div>
          {!live && (
            <fieldset><legend className="mb-1.5 text-sm font-medium">When should students get it?</legend>
              <div className="flex flex-wrap gap-2">{[['now', 'Publish immediately'], ['later', 'Schedule for later']].map(([v, l]) => <button key={v} type="button" aria-pressed={p.mode === v} onClick={() => set({ mode: v })} className={`rounded-full border border-night/12 px-4 py-2 text-sm font-semibold aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>{l}</button>)}</div>
            </fieldset>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {later
              ? <div><Label text="Publish on"><input type="datetime-local" min={nowLocal()} value={p.publishAt} onChange={(e) => set({ publishAt: e.target.value })} className={field} /></Label><Error>{p.publishAt && errors.publishAt}</Error></div>
              : <Label text="Announcement date"><input type="date" value={p.date} onChange={(e) => set({ date: e.target.value || today() })} className={field} /></Label>}
            <div><Label text="Expiry date (optional)" hint="Students stop seeing it after this day."><input type="date" value={p.expires} onChange={(e) => set({ expires: e.target.value })} className={field} /></Label><Error>{errors.expires}</Error></div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-night/8 pt-4">
            {!valid && <p className={`mr-auto ${note}`}>{errors.title || errors.html || errors.publishAt || errors.expires || errors.links}</p>}
            {!live && <Button variant="light" disabled={!p.title.trim() && !plainText(p.html)} onClick={() => save(true)}>Save draft</Button>}
            <Button disabled={!valid} onClick={() => setStep(3)}>Preview</Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <>
          <p className="text-sm font-medium">This is what students will see</p>
          <Preview p={p} subject={cls.subject} by={faculty.name} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="light" onClick={() => setStep(2)}>Back to editing</Button>
            {!live && <Button variant="light" onClick={() => save(true)}>Save draft</Button>}
            <Button disabled={!valid} onClick={() => setConfirming(true)}>{live ? 'Save changes' : later ? 'Schedule' : 'Publish'}</Button>
          </div>
        </>
      )}

      {confirming && (
        <Modal title={live ? 'Save the changes?' : later ? 'Schedule this announcement?' : 'Publish this announcement?'} onClose={() => setConfirming(false)}>
          <dl className="space-y-2 text-sm">
            {[['Class', classTitle(cls)], ['Recipients', `${count} enrolled students`], ['Title', p.title], ...(later ? [['Goes out', niceWhen(p.publishAt)]] : [])].map(([k, v]) => <div key={k} className="flex gap-3"><dt className="w-24 shrink-0 text-night/55">{k}</dt><dd className="font-medium break-words">{v}</dd></div>)}
          </dl>
          <div className="mt-5 flex justify-end gap-2"><Button variant="light" onClick={() => setConfirming(false)}>Go back</Button><Button onClick={() => save(false)}>{live ? 'Save changes' : later ? 'Confirm schedule' : 'Publish now'}</Button></div>
        </Modal>
      )}
    </div>
  )
}
