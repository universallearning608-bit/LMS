/* Small inputs shared by the content editors. */
import { Plus, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import { ring } from '../../../../components/portal/ui'
import { field, link } from '../kit'
import { saveFile, usedBytes } from '../../services/teacherApi'

export const Label = ({ text, hint, children }) => <label className="block text-sm font-medium">{text}{children}{hint && <span className="mt-1 block text-xs font-normal text-night/50">{hint}</span>}</label>
export const Area = ({ rows = 4, className = '', ...props }) => <textarea rows={rows} className={`${field} !h-auto py-3 ${className}`} {...props} />
export const Add = ({ onClick, children }) => <button type="button" onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-full border border-dashed border-night/25 px-4 py-2 text-sm font-medium hover:border-night/50 ${ring}`}><Plus size={14} aria-hidden /> {children}</button>
export const Remove = ({ onClick, label, disabled }) => <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className={`grid size-9 shrink-0 place-items-center rounded-full text-night/45 hover:bg-night/6 hover:text-night disabled:opacity-25 ${ring}`}><Trash2 size={15} aria-hidden /></button>

/* one file, checked against the class limits before it is stored */
export function FileField({ cls, item, set, accept, label }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pick = async (file) => {
    if (!file) return
    setError('')
    if (!accept.split(',').some((e) => file.name.toLowerCase().endsWith(e))) return setError('This kind of file is not allowed here.')
    if (file.size > cls.maxFileMB * 1048576) return setError(`The limit is ${cls.maxFileMB} MB for one file.`)
    if (usedBytes(cls) + file.size > cls.storageMB * 1048576) return setError('This class does not have enough storage left.')
    setBusy(true)
    try { set(await saveFile(file)) } catch { setError('The file could not be saved. Check your connection and try again.') }
    setBusy(false)
  }
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }} className="mt-1.5 flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border border-dashed border-night/20 px-4 py-6 text-center text-sm hover:border-night/45 focus-within:border-night">
        <Upload size={18} aria-hidden className="text-night/45" />
        <span>{busy ? 'Saving…' : item.fileId ? item.name : 'Drop a file here, or choose one'}</span>
        <span className="text-xs text-night/45">{accept.replaceAll(',', ' ')}, up to {cls.maxFileMB} MB</span>
        <input type="file" accept={accept} className="sr-only" onChange={(e) => { pick(e.target.files[0]); e.target.value = '' }} />
      </label>
      {item.fileId && <button type="button" className={`mt-1 ${link}`} onClick={() => set({ fileId: '', name: '', size: 0 })}>Remove file</button>}
      {error && <p role="alert" className="mt-1 text-xs font-medium text-[#a4452b]">{error}</p>}
    </div>
  )
}
