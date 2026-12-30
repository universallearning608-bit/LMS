/* The announcement as students see it; faculty preview uses the same component. */
import { ExternalLink } from 'lucide-react'
import { FileList } from '../assignments/Files'
import { draw, prose } from '../content/rich'
import { niceDate } from '../portals/teacher/lib/grades'
import { Chip, link } from '../portals/teacher/components/kit'
import { dateOf, priorityTone } from './model'

export const accent = { Urgent: 'border-l-4 !border-l-rotation-2', Important: 'border-l-4 !border-l-rotation-1', Normal: '' }

export function Tags({ p, children }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {p.priority !== 'Normal' && <Chip tone={priorityTone[p.priority]}>{p.priority}</Chip>}
      <Chip>{p.category}</Chip>
      {children}
    </span>
  )
}

export function Content({ p }) {
  return (
    <div className="space-y-3">
      {p.html ? <div className={`break-words ${prose}`} dangerouslySetInnerHTML={{ __html: draw(p.html) }} /> : <p className="text-[15px] leading-7 whitespace-pre-line">{p.body}</p>}
      {p.links?.length > 0 && <ul className="space-y-1">{p.links.map((l) => <li key={l.id}><a href={l.url} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-1.5 ${link}`}><ExternalLink size={14} aria-hidden /> {l.label || l.url}</a></li>)}</ul>}
      {p.attachments?.length > 0 && <FileList files={p.attachments} />}
      {p.expires && <p className="text-xs text-night/50">Valid until {niceDate(p.expires)}</p>}
    </div>
  )
}

export function Preview({ p, subject, by }) {
  return (
    <article className={`rounded-3xl border border-night/10 bg-white p-5 ${accent[p.priority]}`}>
      <Tags p={p} />
      <h3 className="mt-2 font-display text-lg font-semibold break-words">{p.title}</h3>
      <p className="mb-3 text-xs text-night/55">{subject}, {by}, {niceDate(dateOf(p))}</p>
      <Content p={p} />
    </article>
  )
}
