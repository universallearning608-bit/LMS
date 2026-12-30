/* Curriculum documents: the list both portals see and, when onChange is given, the teacher's upload tools.
   Files live in this browser's storage; the curriculum only keeps {fileId, name, size, category}. */
import { Download, Eye, FileSpreadsheet, FileText, Pencil, RefreshCw, Trash2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, ring } from '../components/portal/ui'
import Modal from '../assignments/Modal'
import { extension, fileBlob, sizeText } from '../assignments/model'
import { docBlocks, download, sheetGrids } from '../portals/teacher/lib/office'
import { saveFile } from '../portals/teacher/services/teacherApi'
import { field, link } from '../portals/teacher/components/kit'
import { SYLLABUS_TYPES } from './model'
import { DOC_CATEGORIES } from './obe'
import { sampleBlob } from './sample'

const icon = `grid size-9 shrink-0 place-items-center rounded-full hover:bg-night/8 ${ring}`

async function blobOf(f) {
  const blob = await fileBlob(f)
  return f.sample != null ? sampleBlob(f, blob) : blob
}

const guess = (name) => [
  [/matrix|mapping/i, 'Outcome mapping matrix'], [/\b(clo|po|pso)s?\b|framework|outcome/i, 'CLO / PO / PSO framework'], [/plan|schedule/i, 'Teaching plan'],
  [/assess|exam|rubric/i, 'Assessment structure'], [/syllabus/i, 'Official syllabus'],
].find(([test]) => test.test(name.replace(/[_-]/g, ' ')))?.[1] ?? 'Curriculum document'

const problem = (file) => (!/\.(pdf|docx|xlsx)$/i.test(file.name) ? `${file.name}: choose a PDF, DOCX or XLSX file.` : file.size > 10 * 1048576 ? `${file.name} is larger than 10 MB.` : '')

/* status(file) may return [tone, text] to say who can see it */
export default function Documents({ files, onChange, status, empty = 'No documents attached.' }) {
  const [messages, setMessages] = useState([])
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(null)
  const [naming, setNaming] = useState(null) // { id, name }

  /* several files at once; with `old`, the one file picked takes its place */
  const take = async (picked, old) => {
    const bad = []
    const saved = []
    setBusy(true)
    for (const file of picked) {
      if (problem(file)) { bad.push(problem(file)); continue }
      if (!old && files.some((f) => f.name.toLowerCase() === file.name.toLowerCase())) { bad.push(`${file.name} is already attached. Use Replace to update it.`); continue }
      try { saved.push({ ...(await saveFile(file)), category: old?.category ?? guess(file.name) }) } catch { bad.push(`${file.name}: this browser could not store the file.`) }
    }
    setBusy(false)
    setMessages(bad)
    if (saved.length) onChange(old ? files.map((f) => (f.fileId === old.fileId ? saved[0] : f)) : [...files, ...saved])
  }
  const change = (id, patch) => onChange(files.map((f) => (f.fileId === id ? { ...f, ...patch } : f)))
  const rename = (e) => {
    e.preventDefault()
    const f = files.find((x) => x.fileId === naming.id)
    const stem = naming.name.trim()
    if (stem) change(f.fileId, { name: `${stem}.${extension(f.name)}` })
    setNaming(null)
  }
  const get = async (f) => {
    const blob = await blobOf(f).catch(() => null)
    if (blob) download(f.name, blob)
    else setMessages([`${f.name} is not stored in this browser.`])
  }
  const shown = files.find((f) => f.fileId === open)

  return (
    <div className="space-y-2">
      {onChange && (
        <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take([...e.dataTransfer.files]) }} className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border border-dashed border-night/20 px-4 py-6 text-center text-sm focus-within:border-night hover:border-night/45">
          <Upload size={18} aria-hidden className="text-night/45" />
          <span className="font-medium">{busy ? 'Saving…' : 'Drop documents here, or choose files'}</span>
          <span className="text-xs text-night/45">Syllabus, outcome framework, mapping matrix, teaching plan, assessment structure. PDF, DOCX or XLSX, up to 10 MB each.</span>
          <input type="file" multiple accept={SYLLABUS_TYPES} aria-label="Curriculum documents" className="sr-only" onChange={(e) => { take([...e.target.files]); e.target.value = '' }} />
        </label>
      )}
      {messages.map((m) => <p key={m} role="alert" className="text-xs font-medium text-[#a4452b]">{m}</p>)}
      {!files.length && !onChange && <p className="text-sm text-night/55">{empty}</p>}
      <ul className="space-y-1.5">
        {files.map((f) => {
          const Icon = extension(f.name) === 'xlsx' ? FileSpreadsheet : FileText
          const seen = status?.(f)
          return (
            <li key={f.fileId} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-night/8 bg-white py-2 pr-2 pl-3">
              <Icon size={18} aria-hidden className="shrink-0 text-night/45" />
              {naming?.id === f.fileId ? (
                <form onSubmit={rename} className="flex min-w-52 flex-1 items-center gap-2">
                  <input autoFocus aria-label={`New name for ${f.name}`} value={naming.name} onChange={(e) => setNaming({ ...naming, name: e.target.value })} onKeyDown={(e) => e.key === 'Escape' && setNaming(null)} className={`${field} !mt-0 !h-9 min-w-0 flex-1`} />
                  <span className="text-xs text-night/50">.{extension(f.name)}</span>
                  <button type="submit" className={link}>Save</button>
                </form>
              ) : (
                <span className="min-w-44 flex-1">
                  <span className="block text-sm font-medium break-words">{f.name}</span>
                  <span className="block text-xs text-night/50">{sizeText(f.size)}{!onChange && `, ${f.category}`}</span>
                </span>
              )}
              {onChange && <select aria-label={`Category of ${f.name}`} value={f.category} onChange={(e) => change(f.fileId, { category: e.target.value })} className={`${field} !mt-0 !h-9 !w-52 max-w-full`}>{DOC_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>}
              {seen && <span className={`rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${seen[0] === 'good' ? 'bg-success/25' : 'bg-warning/25'}`}>{seen[1]}</span>}
              <span className="ml-auto flex">
                <button type="button" className={icon} title="Preview" aria-label={`Preview ${f.name}`} onClick={() => setOpen(f.fileId)}><Eye size={16} aria-hidden /></button>
                <button type="button" className={icon} title="Download" aria-label={`Download ${f.name}`} onClick={() => get(f)}><Download size={16} aria-hidden /></button>
                {onChange && <>
                  <button type="button" className={icon} title="Rename" aria-label={`Rename ${f.name}`} onClick={() => setNaming({ id: f.fileId, name: f.name.replace(/\.[^.]+$/, '') })}><Pencil size={16} aria-hidden /></button>
                  <label className={`${icon} cursor-pointer focus-within:outline-2 focus-within:outline-night`} title="Replace"><RefreshCw size={16} aria-hidden /><input type="file" accept={SYLLABUS_TYPES} aria-label={`Replace ${f.name}`} className="sr-only" onChange={(e) => { take([...e.target.files], f); e.target.value = '' }} /></label>
                  <button type="button" className={icon} title="Remove" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((x) => x.fileId !== f.fileId))}><Trash2 size={16} aria-hidden /></button>
                </>}
              </span>
            </li>
          )
        })}
      </ul>
      {shown && <Preview file={shown} onClose={() => setOpen(null)} onDownload={() => get(shown)} />}
    </div>
  )
}

const Rows = ({ rows }) => (
  <div className="overflow-x-auto rounded-2xl border border-night/10">
    <table className="w-full text-left text-sm"><tbody className="divide-y divide-night/8">{rows.map((r, i) => <tr key={i} className={i ? '' : 'bg-night/4 font-medium'}>{r.map((c, n) => <td key={n} className="px-3 py-2 align-top">{c}</td>)}</tr>)}</tbody></table>
  </div>
)

function Preview({ file, onClose, onDownload }) {
  const [view, setView] = useState({ kind: 'loading' })
  useEffect(() => {
    let url
    let gone = false
    ;(async () => {
      try {
        const blob = await blobOf(file)
        if (!blob) return setView({ kind: 'missing' })
        const type = extension(file.name)
        if (type === 'pdf') {
          if (gone) return
          url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
          return setView({ kind: 'pdf', url })
        }
        const buffer = await blob.arrayBuffer()
        const blocks = type === 'docx' ? await docBlocks(buffer) : (await sheetGrids(buffer)).filter((g) => g.length).map((table) => ({ table }))
        if (!gone) setView({ kind: 'blocks', blocks })
      } catch { if (!gone) setView({ kind: 'broken' }) }
    })()
    return () => { gone = true; if (url) URL.revokeObjectURL(url) }
  }, [file])

  const say = { loading: 'Opening the file.', missing: 'This file is not stored in this browser.', broken: 'This file cannot be previewed. Download it to read it.' }[view.kind]
  return (
    <Modal title={file.name} onClose={onClose} wide>
      {say && <p className="py-10 text-center text-sm text-night/55">{say}</p>}
      {view.kind === 'pdf' && <iframe src={view.url} title={file.name} className="h-[60svh] w-full rounded-2xl border border-night/10" />}
      {view.kind === 'blocks' && (
        <div className="max-h-[60svh] space-y-2 overflow-y-auto text-sm leading-6">
          {view.blocks.length ? view.blocks.map((b, i) => (b.table ? <Rows key={i} rows={b.table} /> : <p key={i}>{b.text}</p>)) : <p className="text-night/55">There is no text to show.</p>}
          <p className="pt-1 text-xs text-night/45">Text and tables only. Download the file for its original layout.</p>
        </div>
      )}
      <Button variant="light" className="mt-4" onClick={onDownload}><Download size={15} aria-hidden /> Download</Button>
    </Modal>
  )
}
