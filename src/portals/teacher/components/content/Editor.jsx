/* One page, top to bottom: where it goes, the content itself, then who sees it and when. */
import { ArrowLeft, Library, Link2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, Tabs, ring } from '../../../../components/portal/ui'
import { ICONS } from '../../../../content/icons'
import { TYPES, problem, statusOf } from '../../../../content/model'
import { Preview } from '../../../../content/Viewer'
import { confirm } from '../../services/notify'
import { nowLocal } from '../../lib/grades'
import { saveFromCourse, withFile, markUsed } from '../../services/contentBank'
import { readFile, usedBytes } from '../../services/teacherApi'
import { itemFields } from '../../../../contentbank/model'
import { toast } from '../../services/notify'
import ImportPicker from '../contentbank/ImportPicker'
import { field, link, note } from '../kit'
import { ActivityFields, DiscussionFields, ResourceFields, VideoFields } from './MediaFields'
import NoteFields from './NoteFields'
import { Label } from './parts'

const fields = { note: NoteFields, video: VideoFields, resource: ResourceFields, activity: ActivityFields, discussion: DiscussionFields }
const files = { read: readFile }
export const NEW = 'new'

const Step = ({ n, title, hint }) => (
  <div className="flex items-baseline gap-3">
    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-night text-xs font-semibold text-mint">{n}</span>
    <div><h3 className="font-display text-base font-semibold">{title}</h3>{hint && <p className={note}>{hint}</p>}</div>
  </div>
)

export default function Editor({ cls, initial, moduleId, isNew, onSave, onClose }) {
  const [item, setItem] = useState(initial)
  const [where, setWhere] = useState(moduleId || NEW)
  const [moduleTitle, setModuleTitle] = useState('')
  const [topicTitle, setTopicTitle] = useState('')
  const [reveal, setReveal] = useState(true)
  const [view, setView] = useState('edit')
  const [when, setWhen] = useState(initial.status === 'draft' ? (isNew ? 'now' : 'draft') : statusOf(initial) === 'published' ? 'now' : 'later')
  const [dirty, setDirty] = useState(false)
  const [picking, setPicking] = useState(false)
  const [imported, setImported] = useState(0)
  const [keep, setKeep] = useState(false)
  /* changing the content of a linked item here makes it an independent copy */
  const set = (patch) => {
    setDirty(true)
    setItem((x) => {
      const next = { ...x, ...patch }
      if (x.linkId && Object.keys(patch).some((k) => !['title', 'topic', 'requires', 'publishAt'].includes(k))) delete next.linkId
      return next
    })
  }
  const bring = async (resource, linked) => {
    setPicking(false)
    if (usedBytes(cls) + (resource.size ?? 0) > cls.storageMB * 1048576) return toast('This class does not have enough storage left.', 'bad')
    const r = await withFile(resource)
    setDirty(true)
    setItem((x) => {
      const next = { ...x, ...itemFields(r, x.type), title: x.title.trim() ? x.title : r.title }
      if (linked) next.linkId = r.id
      else delete next.linkId
      return next
    })
    setImported((n) => n + 1)
    setKeep(false)
    markUsed('r', [r.id])
  }
  const Fields = fields[item.type]
  const Icon = ICONS[item.type]
  const module = cls.modules.find((m) => m.id === where)
  const others = cls.modules.flatMap((m) => m.items).filter((i) => i.id !== item.id && i.requires !== item.id)

  useEffect(() => { window.scrollTo(0, 0) }, [])
  useEffect(() => {
    if (!dirty) return
    const stop = (e) => e.preventDefault()
    window.addEventListener('beforeunload', stop)
    return () => window.removeEventListener('beforeunload', stop)
  }, [dirty])

  const place = where === NEW && !moduleTitle.trim() ? 'Name the new module in step 1.' : item.topic === NEW && !topicTitle.trim() ? 'Name the new topic in step 1.' : ''
  const past = when === 'later' && (!item.publishAt || item.publishAt <= nowLocal())
  const blocked = place || (when === 'draft' ? (item.title.trim() ? '' : 'Add a title.') : problem(item) || (past ? 'Choose a date and time in the future.' : ''))
  const close = async () => (!dirty || await confirm('Leave without saving?', 'Your changes to this content will be lost.', 'Leave')) && onClose()
  const save = () => {
    if (blocked) return
    const status = { draft: 'draft', now: 'published', later: 'scheduled' }[when]
    onSave({ ...item, title: item.title.trim(), status, publishAt: when === 'later' ? item.publishAt : '' },
      { moduleId: where, moduleTitle: moduleTitle.trim(), topicTitle: topicTitle.trim(), show: when !== 'draft' && (where === NEW || reveal) })
    if (keep && !item.linkId) saveFromCourse({ ...item, title: item.title.trim() }, cls.subject, item.topic === NEW ? topicTitle.trim() : module?.topics?.find((t) => t.id === item.topic)?.title ?? '')
  }
  const pill = 'cursor-pointer rounded-2xl border border-night/12 px-4 py-3 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink has-focus-visible:outline-2'

  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={close} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> Back to content</button>
        <Tabs label="Editor view" value={view} onChange={setView} options={[['edit', 'Edit'], ['preview', 'Student preview']]} />
      </div>
      <p className={`flex items-center gap-2 ${note}`}><Icon size={16} aria-hidden /> {isNew ? 'New ' : ''}{TYPES[item.type].label.toLowerCase()}</p>

      {view === 'preview' && <><h2 className="font-display text-2xl font-semibold tracking-tight">{item.title || 'Untitled'}</h2><Preview item={item} files={files} /></>}

      <div className={view === 'edit' ? 'space-y-3' : 'hidden'}>
        <Card className="space-y-4">
          <Step n={1} title="Title and place" hint="Name it and choose where students will find it." />
          <Label text="Title"><input value={item.title} placeholder={{ note: 'Notes: stacks and queues', video: 'Lecture: how a stack works', resource: 'Unit 1 slides', activity: 'Revise the key terms', discussion: 'Where have you seen a queue?' }[item.type]} onChange={(e) => set({ title: e.target.value })} className={field} /></Label>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label text="Module"><select value={where} onChange={(e) => { setWhere(e.target.value); set({ topic: '' }) }} className={field}>{cls.modules.map((m) => <option key={m.id} value={m.id}>{m.week}: {m.title}</option>)}<option value={NEW}>+ New module</option></select></Label>
              {where === NEW && <input aria-label="New module name" placeholder="New module name, e.g. Stacks and queues" value={moduleTitle} onChange={(e) => { setModuleTitle(e.target.value); setDirty(true) }} className={`${field} !mt-0`} />}
            </div>
            <div className="space-y-2">
              <Label text="Topic (optional)"><select value={item.topic} onChange={(e) => set({ topic: e.target.value })} className={field}><option value="">No topic</option>{(module?.topics ?? []).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}<option value={NEW}>+ New topic</option></select></Label>
              {item.topic === NEW && <input aria-label="New topic name" placeholder="New topic name" value={topicTitle} onChange={(e) => setTopicTitle(e.target.value)} className={`${field} !mt-0`} />}
            </div>
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-3">
          <Step n={2} title="Add the content" />
          <Button variant="light" onClick={() => setPicking(true)}><Library size={15} aria-hidden /> Import from Content Bank</Button>
        </div>
        {item.linkId && <p className="flex flex-wrap items-center gap-2 rounded-2xl bg-night/5 px-4 py-3 text-sm"><Link2 size={15} aria-hidden /> Linked to the Content Bank. Changing the content here unlinks it. <button type="button" className={link} onClick={() => { setDirty(true); setItem(({ linkId, ...x }) => x) }}>Unlink</button></p>}
        <Fields key={imported} cls={cls} item={item} set={set} />
        {picking && <ImportPicker type={item.type} maxFileMB={cls.maxFileMB} onPick={bring} onClose={() => setPicking(false)} />}

        <Card className="space-y-4">
          <Step n={3} title="Share with students" />
          <fieldset className="grid gap-2 sm:grid-cols-3">
            <legend className="sr-only">Publication</legend>
            {[['now', 'Publish now', 'Students see it straight away'], ['later', 'Schedule', 'Opens on a date you choose'], ['draft', 'Save as draft', 'Only you can see it']].map(([v, t, hint]) => (
              <label key={v} className={pill}><input type="radio" name="when" className="sr-only" checked={when === v} onChange={() => { setWhen(v); setDirty(true) }} /><span className="block font-semibold">{t}</span><span className="block text-xs opacity-60">{hint}</span></label>
            ))}
          </fieldset>
          {when === 'later' && <Label text="Publish on"><input type="datetime-local" min={nowLocal()} value={item.publishAt} onChange={(e) => set({ publishAt: e.target.value })} className={`${field} sm:!w-72`} /></Label>}
          {others.length > 0 && <Label text="Students must first finish (optional)"><select value={item.requires} onChange={(e) => set({ requires: e.target.value })} className={field}><option value="">Nothing, open to all</option>{others.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}</select></Label>}
          {module && !module.published && when !== 'draft' && <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-night" checked={reveal} onChange={(e) => setReveal(e.target.checked)} />This module is hidden. Show it to students too.</label>}
          {!item.linkId && <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-night" checked={keep} onChange={(e) => { setKeep(e.target.checked); setDirty(true) }} /><span><span className="block font-medium">Also save to Content Bank</span><span className={note}>Keeps a private copy for reuse. It is not shared and not shown to students.</span></span></label>}
          <div className="flex flex-wrap items-center gap-3 border-t border-night/8 pt-4">
            <Button className="min-w-40" disabled={Boolean(blocked)} onClick={save}>{{ draft: 'Save draft', now: 'Publish', later: 'Schedule' }[when]}</Button>
            <Button variant="light" className={ring} onClick={() => { setView('preview'); window.scrollTo(0, 0) }}>Preview</Button>
            {blocked && <p role="status" className={note}>{blocked}</p>}
          </div>
        </Card>
      </div>
    </div>
  )
}
