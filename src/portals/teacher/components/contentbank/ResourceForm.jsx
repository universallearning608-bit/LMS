/* Add a link, or edit a resource's details, address or file. Saving keeps the previous version. */
import { useState } from 'react'
import { Button, Drawer } from '../../../../components/portal/ui'
import { ACCEPT, LEVELS, duplicatesOf, kindOf, sizeText, tagList } from '../../../../contentbank/model'
import { fingerprint, saveResource, syncLinks, usesOf } from '../../services/contentBank'
import { confirm, toast } from '../../services/notify'
import { saveFile } from '../../services/teacherApi'
import { tenant } from '../../services/tenant'
import { field, link, note } from '../kit'
import { Area } from '../content/parts'

export default function ResourceForm({ resource, mine, folders, folderId, subjects, classes, storage, onClose }) {
  const [v, setV] = useState(() => ({ title: '', description: '', subject: '', topic: '', level: 'Medium', folderId, url: '', ...resource, tags: (resource?.tags ?? []).join(', ') }))
  const [file, setFile] = useState(null)
  const [what, setWhat] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const isLink = !resource || resource.kind === 'link'
  const hasFile = resource && (resource.fileId || resource.data)
  const badUrl = isLink && v.url && !/^https?:\/\/\S+\.\S+/i.test(v.url)
  const badFile = file && (!kindOf(file.name) ? 'This kind of file is not supported.' : file.size > tenant.storage.maxFileMB * 1048576 ? `Larger than ${tenant.storage.maxFileMB} MB.` : storage.mine + file.size > tenant.storage.educatorMB * 1048576 ? 'Not enough storage left.' : '')
  const twin = isLink && v.url ? duplicatesOf({ id: resource?.id, url: v.url }, mine)[0] : null
  const valid = v.title.trim() && !badUrl && !badFile && (!isLink || v.url)

  const submit = async (e) => {
    e.preventDefault()
    if (!valid || busy) return
    const values = { title: v.title.trim(), description: v.description.trim(), subject: v.subject.trim(), topic: v.topic.trim(), level: v.level, folderId: v.folderId ?? '', tags: tagList(v.tags), ...(isLink ? { url: v.url.trim(), kind: 'link' } : {}) }
    const uses = resource ? usesOf(classes, resource.id) : []
    const live = uses.filter((u) => u.item.status !== 'draft').length
    const changesCopies = uses.length && (file || values.url !== resource.url || values.description !== resource.description)
    if (changesCopies && !await confirm('Update the linked course items too?', `${uses.length} course item${uses.length > 1 ? 's are' : ' is'} linked to this.${live ? ` ${live} already published or scheduled, so students will see the change.` : ''}`, 'Save and update')) return
    setBusy(true)
    try {
      if (file) Object.assign(values, await saveFile(file), { hash: await fingerprint(file), kind: kindOf(file.name), data: '', sample: false })
      saveResource(values, resource, what.trim() || (file ? 'File replaced' : 'Details edited'))
      if (changesCopies) syncLinks({ ...resource, ...values })
      toast(resource ? 'Saved' : 'Link added')
      onClose()
    } catch { toast('This browser could not store the file.', 'bad'); setBusy(false) }
  }
  const label = 'block text-sm font-medium'
  const error = 'mt-1 text-xs font-medium text-[#a4452b]'

  return (
    <Drawer title={resource ? 'Edit resource' : 'Add a link'} onClose={onClose}>
      <form noValidate onSubmit={submit} className="space-y-4">
        {isLink && <label className={label}>Web address<input type="url" value={v.url} onChange={set('url')} placeholder="https://" className={field} />{badUrl && <p className={error}>Start the link with http:// or https://</p>}{twin && <p className={error}>You already have this link: “{twin.title}”.</p>}</label>}
        <label className={label}>Title<input value={v.title} onChange={set('title')} className={field} /></label>
        <label className={label}>Description<Area rows={3} value={v.description} onChange={set('description')} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Subject<input list="cb-subjects-f" value={v.subject} onChange={set('subject')} className={field} /></label>
          <label className={label}>Topic<input value={v.topic} onChange={set('topic')} className={field} /></label>
          <label className={label}>Difficulty<select value={v.level} onChange={set('level')} className={field}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
          <label className={label}>Folder<select value={v.folderId ?? ''} onChange={set('folderId')} className={field}><option value="">No folder</option>{folders.map((f) => <option key={f.id} value={f.id}>{f.path}</option>)}</select></label>
        </div>
        <label className={label}>Tags, separated by commas<input value={v.tags} onChange={set('tags')} className={field} /></label>
        <datalist id="cb-subjects-f">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
        {hasFile && (
          <div>
            <p className="text-sm font-medium">File</p>
            <p className={note}>{resource.name}, {sizeText(resource.size)}</p>
            <label className={`mt-1 inline-block cursor-pointer has-focus-visible:outline-2 ${link}`}>{file ? `New file: ${file.name}` : 'Upload a new version'}<input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => setFile(e.target.files[0] ?? null)} /></label>
            {badFile && <p className={error}>{badFile}</p>}
          </div>
        )}
        {resource && <label className={label}>What changed (optional)<input value={what} onChange={(e) => setWhat(e.target.value)} className={field} /></label>}
        <Button type="submit" className="w-full" disabled={!valid || busy}>{busy ? 'Saving…' : 'Save'}</Button>
      </form>
    </Drawer>
  )
}
