/* Drag and drop or choose many files. Each shows its progress; likely duplicates wait for a decision. */
import { CircleCheck, TriangleAlert, Upload as UploadIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button, Drawer, Progress } from '../../../../components/portal/ui'
import { ACCEPT, LEVELS, duplicatesOf, kindOf, sizeText, tagList, uid } from '../../../../contentbank/model'
import { fingerprint, saveResource } from '../../services/contentBank'
import { saveFile } from '../../services/teacherApi'
import { tenant } from '../../services/tenant'
import { field, note } from '../kit'

export default function Upload({ mine, storage, folders, folderId, subjects, initialFiles, onClose }) {
  const [meta, setMeta] = useState({ folderId, subject: '', topic: '', tags: '', level: 'Medium' })
  const [rows, setRows] = useState(() => (initialFiles ?? []).map((file) => ({ key: uid(), file, percent: 0, state: 'waiting' })))
  const [busy, setBusy] = useState(false)
  const stored = useRef([])
  const patch = (key, p) => setRows((s) => s.map((r) => (r.key === key ? { ...r, ...p } : r)))
  const add = (files) => setRows((s) => [...s, ...[...files].map((file) => ({ key: uid(), file, percent: 0, state: 'waiting' }))])
  const limit = tenant.storage.maxFileMB * 1048576
  const problem = (f) => (!kindOf(f.name) ? 'This kind of file is not supported.' : f.size > limit ? `Larger than ${tenant.storage.maxFileMB} MB.` : !f.size ? 'The file is empty.' : '')

  const run = async (list) => {
    setBusy(true)
    let used = storage.mine + stored.current.reduce((n, r) => n + r.size, 0)
    let college = storage.institution + stored.current.reduce((n, r) => n + r.size, 0)
    for (const row of list) {
      const { file, key } = row
      if (problem(file)) continue
      if (used + file.size > tenant.storage.educatorMB * 1048576 || college + file.size > tenant.storage.institutionMB * 1048576) { patch(key, { state: 'failed', why: 'Not enough storage left.' }); continue }
      try {
        patch(key, { state: 'reading' })
        const hash = await fingerprint(file, (percent) => patch(key, { percent }))
        const twin = duplicatesOf({ hash, name: file.name, size: file.size }, [...mine, ...stored.current])[0]
        if (twin && !row.anyway) { patch(key, { state: 'duplicate', why: `Looks the same as “${twin.title}”.`, percent: 0 }); continue }
        patch(key, { state: 'saving', percent: 90 })
        const kept = await saveFile(file)
        const record = { ...meta, ...kept, hash, kind: kindOf(file.name), title: file.name.replace(/\.[^.]+$/, ''), tags: tagList(meta.tags) }
        const id = saveResource(record)
        stored.current.push({ ...record, id })
        used += file.size; college += file.size
        patch(key, { state: 'done', percent: 100 })
      } catch { patch(key, { state: 'failed', why: 'This browser could not store the file.' }) }
    }
    setBusy(false)
  }
  const waiting = rows.filter((r) => r.state === 'waiting' && !problem(r.file))
  const done = rows.filter((r) => r.state === 'done').length
  const set = (k) => (e) => setMeta({ ...meta, [k]: e.target.value })

  return (
    <Drawer wide title="Upload resources" onClose={onClose}>
      <div className="space-y-4">
        <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); add(e.dataTransfer.files) }} className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border border-dashed border-night/25 px-4 py-7 text-center text-sm hover:border-night/50 focus-within:border-night">
          <UploadIcon size={20} aria-hidden className="text-night/45" />
          <span className="font-medium">Drop files here, or choose several</span>
          <span className="text-xs text-night/50">Documents, slides, video, audio, images, diagrams, datasets and code. Up to {tenant.storage.maxFileMB} MB each.</span>
          <input type="file" multiple accept={ACCEPT} className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">Folder<select value={meta.folderId} onChange={set('folderId')} className={field}><option value="">No folder</option>{folders.map((f) => <option key={f.id} value={f.id}>{f.path}</option>)}</select></label>
          <label className="text-sm font-medium">Difficulty<select value={meta.level} onChange={set('level')} className={field}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
          <label className="text-sm font-medium">Subject (optional)<input list="cb-subjects" value={meta.subject} onChange={set('subject')} className={field} /></label>
          <label className="text-sm font-medium">Topic (optional)<input value={meta.topic} onChange={set('topic')} className={field} /></label>
          <label className="text-sm font-medium sm:col-span-2">Tags, separated by commas<input value={meta.tags} onChange={set('tags')} className={field} /></label>
          <datalist id="cb-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
        </div>
        {rows.length > 0 && (
          <ul className="divide-y divide-night/8" aria-label="Files">
            {rows.map((r) => {
              const why = problem(r.file) || r.why
              return (
                <li key={r.key} className="space-y-1.5 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate font-medium">{r.file.name}</span><span className="shrink-0 text-xs text-night/50">{sizeText(r.file.size)}</span>
                    {r.state === 'done' ? <CircleCheck size={16} aria-label="Uploaded" className="text-mint-deep" /> : !busy && <button type="button" className="text-xs underline" onClick={() => setRows((s) => s.filter((x) => x.key !== r.key))}>Remove</button>}
                  </div>
                  {['reading', 'saving'].includes(r.state) && <Progress value={r.percent} label={`Uploading ${r.file.name}`} />}
                  {why && <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-[#a4452b]"><TriangleAlert size={13} aria-hidden />{why}
                    {r.state === 'duplicate' && !busy && <button type="button" className="ml-2 underline" onClick={() => { patch(r.key, { state: 'waiting', why: '', anyway: true }); run([{ ...r, anyway: true }]) }}>Upload anyway</button>}</p>}
                </li>
              )
            })}
          </ul>
        )}
        <div className="flex items-center gap-3">
          <Button disabled={busy || !waiting.length} onClick={() => run(waiting)}>{busy ? 'Uploading…' : `Upload ${waiting.length || ''} file${waiting.length === 1 ? '' : 's'}`}</Button>
          {done > 0 && !busy && <Button variant="light" onClick={onClose}>Done</Button>}
          <p role="status" className={note}>{done > 0 && `${done} uploaded`}</p>
        </div>
      </div>
    </Drawer>
  )
}
