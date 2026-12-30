/* File rows and the preview window, where a teacher can also leave notes on a submitted document. */
import { Download, Eye, FileText, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, ring } from '../components/portal/ui'
import { uid } from '../portals/teacher/services/teacherApi'
import Modal from './Modal'
import { downloadFile, extension, fileBlob, sizeText } from './model'

const icon = `grid size-9 shrink-0 place-items-center rounded-full hover:bg-night/8 ${ring}`
const IMAGES = ['png', 'jpg', 'jpeg', 'gif', 'webp']
const TEXT = ['txt', 'md', 'csv', 'py', 'java', 'c', 'cpp', 'js', 'ipynb']

export function FileList({ files, onRemove, notes = {}, onNotes, empty }) {
  const [open, setOpen] = useState(null)
  if (!files.length) return empty ? <p className="text-sm text-night/50">{empty}</p> : null
  return (
    <>
      <ul className="space-y-1.5">
        {files.map((f) => (
          <li key={f.fileId} className="flex items-center gap-2 rounded-2xl border border-night/8 bg-white py-1.5 pr-1.5 pl-3">
            <FileText size={17} aria-hidden className="shrink-0 text-night/45" />
            <span className="mr-auto min-w-0"><span className="block truncate text-sm font-medium">{f.name}</span><span className="block text-xs text-night/50">{sizeText(f.size)}{notes[f.fileId]?.length ? `, ${notes[f.fileId].length} note${notes[f.fileId].length > 1 ? 's' : ''}` : ''}</span></span>
            <button type="button" className={icon} title="Preview" aria-label={`Preview ${f.name}`} onClick={() => setOpen(f.fileId)}><Eye size={16} aria-hidden /></button>
            <button type="button" className={icon} title="Download" aria-label={`Download ${f.name}`} onClick={() => downloadFile(f)}><Download size={16} aria-hidden /></button>
            {onRemove && <button type="button" className={icon} title="Remove" aria-label={`Remove ${f.name}`} onClick={() => onRemove(f)}><Trash2 size={16} aria-hidden /></button>}
          </li>
        ))}
      </ul>
      {files.some((f) => f.fileId === open) && <Preview file={files.find((f) => f.fileId === open)} notes={notes[open] ?? []} onNotes={onNotes && ((list) => onNotes(open, list))} onClose={() => setOpen(null)} />}
    </>
  )
}

function Preview({ file, notes, onNotes, onClose }) {
  const [view, setView] = useState({ kind: 'loading' })
  const [draft, setDraft] = useState(null) // {x, y} on a page or picture, or {page}
  const [text, setText] = useState('')

  useEffect(() => {
    let url
    let gone = false
    const ext = extension(file.name)
    ;(async () => {
      if (file.sample != null) return setView({ kind: 'text', body: file.sample })
      const blob = await fileBlob(file)
      if (gone) return
      if (!blob) return setView({ kind: 'missing' })
      if (TEXT.includes(ext)) { const body = await blob.slice(0, 100000).text(); if (!gone) setView({ kind: 'text', body }); return }
      if (IMAGES.includes(ext) || ext === 'pdf') { url = URL.createObjectURL(ext === 'pdf' ? new Blob([blob], { type: 'application/pdf' }) : blob); return setView({ kind: ext === 'pdf' ? 'pdf' : 'image', url }) }
      setView({ kind: 'other' })
    })()
    return () => { gone = true; if (url) URL.revokeObjectURL(url) }
  }, [file])

  const pinned = view.kind === 'text' || view.kind === 'image' // only these keep a pin in place
  const place = (e) => {
    if (!onNotes) return
    const box = e.currentTarget.getBoundingClientRect()
    setDraft({ x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 })
  }
  const save = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    onNotes([...notes, { id: uid(), ...draft, text: text.trim() }])
    setDraft(null)
    setText('')
  }
  const pin = (n, label) => <span key={label} aria-hidden style={{ left: `${n.x}%`, top: `${n.y}%` }} className="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-night text-xs font-semibold text-mint">{label}</span>

  return (
    <Modal title={file.name} onClose={onClose} wide>
      {view.kind === 'loading' && <p className="py-10 text-center text-sm text-night/55">Opening the file.</p>}
      {view.kind === 'missing' && <p className="py-10 text-center text-sm text-night/55">This file is not stored in this browser.</p>}
      {view.kind === 'other' && <p className="rounded-2xl bg-night/5 px-4 py-8 text-center text-sm text-night/60">Word, PowerPoint, Excel and ZIP files cannot be previewed here. Download it to read it.</p>}
      {view.kind === 'pdf' && <iframe src={view.url} title={file.name} className="h-[60svh] w-full rounded-2xl border border-night/10" />}
      {pinned && (
        <div className={`relative mx-auto ${onNotes ? 'cursor-crosshair' : ''} ${view.kind === 'image' ? 'w-fit' : 'max-w-2xl'}`} onClick={place}>
          {view.kind === 'image' ? <img src={view.url} alt={file.name} className="max-w-full rounded-2xl" />
            : <div className="min-h-96 rounded-2xl border border-night/12 bg-white px-6 py-6 text-sm leading-7 whitespace-pre-wrap shadow-sm">{view.body}</div>}
          {notes.map((n, i) => n.x != null && pin(n, i + 1))}
          {draft?.x != null && pin(draft, '+')}
        </div>
      )}
      {onNotes && (pinned ? <p className="mt-3 text-sm text-night/55">Click the document to add a note at that spot.</p>
        : <Button variant="light" className="mt-3" onClick={() => setDraft({ page: 1 })}>Add a note</Button>)}
      {draft && (
        <form onSubmit={save} className="mt-2 flex flex-wrap gap-2">
          {draft.page != null && <label className="flex items-center gap-2 text-sm">Page <input type="number" min={1} value={draft.page} onChange={(e) => setDraft({ page: +e.target.value })} className="h-10 w-20 rounded-xl border border-night/12 px-3" /></label>}
          <input autoFocus aria-label="Note" placeholder="Your note" value={text} onChange={(e) => setText(e.target.value)} className="h-10 min-w-48 flex-1 rounded-2xl border border-night/12 px-4 text-sm" />
          <Button type="submit" disabled={!text.trim()}>Add</Button>
          <Button variant="light" onClick={() => setDraft(null)}>Cancel</Button>
        </form>
      )}
      {notes.length > 0 && (
        <ol className="mt-4 space-y-1.5" aria-label="Notes on this document">
          {notes.map((n, i) => (
            <li key={n.id} className="flex items-start gap-3 rounded-2xl bg-night/5 px-3 py-2 text-sm">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-night text-xs font-semibold text-mint">{i + 1}</span>
              <span className="mr-auto">{n.page != null && <strong className="mr-1">Page {n.page}:</strong>}{n.text}</span>
              {onNotes && <button type="button" className={icon} aria-label={`Delete note ${i + 1}`} onClick={() => onNotes(notes.filter((x) => x.id !== n.id))}><Trash2 size={15} aria-hidden /></button>}
            </li>
          ))}
        </ol>
      )}
      <Button variant="light" className="mt-4" onClick={() => downloadFile(file)}><Download size={15} aria-hidden /> Download</Button>
    </Modal>
  )
}
