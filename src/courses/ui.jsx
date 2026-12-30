/* Small pieces shared by the course screens of both portals. */
import { BarChart3, Clock, Download, PlayCircle } from 'lucide-react'
import { ring } from '../components/portal/ui'
import { length, lessonsOf, minutesOf } from './model'

const tints = ['var(--color-mint)', 'var(--color-rotation-3)', 'var(--color-rotation-1)', 'var(--color-rotation-4)']
const tintOf = (text) => tints[[...String(text)].reduce((n, c) => n + c.charCodeAt(0), 0) % tints.length]

/* the uploaded thumbnail, or a cover drawn from the category */
export function Cover({ content, className = '' }) {
  if (content.thumbnail) return <img src={content.thumbnail} alt="" className={`aspect-video w-full object-cover ${className}`} />
  const tint = tintOf(content.category || content.title)
  return (
    <div aria-hidden className={`relative aspect-video w-full overflow-hidden bg-night ${className}`}>
      <div className="absolute -top-1/2 -right-1/4 size-[90%] rounded-full opacity-70" style={{ background: `radial-gradient(closest-side, ${tint}, transparent)` }} />
      <div className="absolute -bottom-6 -left-6 size-24 rounded-full border-[14px] opacity-30" style={{ borderColor: tint }} />
      <p className="absolute right-4 bottom-3 left-4 line-clamp-2 font-display text-lg leading-tight font-bold text-ink">{content.subcategory || content.category || 'New course'}</p>
    </div>
  )
}

export function Meta({ content, className = 'text-night/55' }) {
  const lessons = lessonsOf(content).length
  return (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs ${className}`}>
      <span className="inline-flex items-center gap-1"><BarChart3 size={13} aria-hidden /> {content.level}</span>
      <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden /> {length(minutesOf(content))}</span>
      <span className="inline-flex items-center gap-1"><PlayCircle size={13} aria-hidden /> {lessons} lesson{lessons === 1 ? '' : 's'}</span>
      <span>{content.language}</span>
    </p>
  )
}
export const priceOf = (content) => (content.settings.price === 'paid' ? `₹${content.settings.amount}` : 'Free')

export async function saveToDevice(file, read) {
  const blob = file.sample ? new Blob([file.sample], { type: 'text/plain' }) : await read(file.fileId).catch(() => null)
  if (!blob) return false
  const url = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
export function Downloads({ files, read }) {
  if (!files?.length) return null
  return (
    <ul className="space-y-2">
      {files.map((f) => <li key={f.fileId}><button type="button" onClick={async () => { if (!(await saveToDevice(f, read))) alert(`${f.name} is not stored in this browser.`) }} className={`flex w-full items-center gap-3 rounded-2xl border border-night/10 bg-white px-4 py-3 text-left text-sm font-medium hover:border-night/35 ${ring}`}><Download size={15} aria-hidden /> <span className="min-w-0 flex-1 truncate">{f.name}</span></button></li>)}
    </ul>
  )
}
