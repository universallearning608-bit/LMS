/* Announcements dashboard, used by a class tab and by the all-classes page. */
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Content, Tags, accent } from '../../../announcements/View'
import { CATEGORIES, PRIORITIES, announcements, dateOf, expired, order, statusOf, statusTone } from '../../../announcements/model'
import { Button, Card, Progress } from '../../../components/portal/ui'
import { classOption, classTitle } from '../lib/classes'
import { active, niceDate, niceWhen, nowLocal } from '../lib/grades'
import { confirm, toast } from '../services/notify'
import { update } from '../services/teacherApi'
import AnnouncementEditor from './announceEditor'
import { Bar, Chip, Empty, Pick, Search, link, note } from './kit'

export default function AnnouncementsBoard({ classes, scope }) {
  const [editor, setEditor] = useState(null) // {} for new, or {classId, post}
  const [status, setStatus] = useState('Published')
  const [f, setF] = useState({ search: '', classId: '', category: '', priority: '' })
  const [open, setOpen] = useState('')
  const set = (patch) => setF((x) => ({ ...x, ...patch }))

  if (editor) return <AnnouncementEditor classes={classes} scope={scope} editing={editor.post && editor} onClose={(message) => { setEditor(null); if (message) { toast(message); setStatus(message.startsWith('Saved draft') ? 'Draft' : message.startsWith('Scheduled') ? 'Scheduled' : status) } }} />

  const all = classes.filter((c) => !scope || c.id === scope).flatMap((c) => announcements(c).map((p) => ({ c, p })))
  const matching = all.filter(({ c, p }) => (!f.classId || c.id === f.classId) && (!f.category || p.category === f.category) && (!f.priority || p.priority === f.priority) && `${p.title} ${p.body}`.toLowerCase().includes(f.search.toLowerCase()))
  const rows = matching.filter((r) => statusOf(r.p) === status).sort((a, b) => order(a.p, b.p))
  const change = (p, patch) => update((s) => { for (const c of s.classes) { const x = c.posts.find((y) => y.id === p.id); if (x) Object.assign(x, patch) } })
  const remove = async (p) => { if (await confirm(`Delete “${p.title}”?`, 'Students will no longer see it. This cannot be undone.')) update((s) => { for (const c of s.classes) c.posts = c.posts.filter((y) => y.id !== p.id) }) }

  return (
    <div className="space-y-3">
      <Bar>
        <div className="mr-auto flex flex-wrap gap-2" role="group" aria-label="Status">
          {['Published', 'Scheduled', 'Draft', 'Archived'].map((s) => (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className="h-10 rounded-full border border-night/8 bg-white px-4 text-sm font-medium aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink">{s} <span className="tabular-nums opacity-60">{matching.filter((r) => statusOf(r.p) === s).length}</span></button>
          ))}
        </div>
        <Button disabled={!classes.length} onClick={() => setEditor({})}><Plus size={16} aria-hidden /> New announcement</Button>
      </Bar>
      <div className="flex flex-wrap gap-2">
        <Search value={f.search} onChange={(v) => set({ search: v })} label="Search announcements" />
        {!scope && <Pick label="Class" value={f.classId} onChange={(v) => set({ classId: v })} options={[['', 'All classes'], ...classes.map(classOption)]} />}
        <Pick label="Category" value={f.category} onChange={(v) => set({ category: v })} options={[['', 'All categories'], ...CATEGORIES.map((c) => [c, c])]} />
        <Pick label="Priority" value={f.priority} onChange={(v) => set({ priority: v })} options={[['', 'Any priority'], ...PRIORITIES.map((c) => [c, c])]} />
      </div>

      <ul className="space-y-3">
        {rows.map(({ c, p }) => {
          const students = active(c)
          const seen = students.filter((s) => p.views?.[s.id])
          const shown = open === p.id
          return (
            <li key={p.id}><Card className={accent[p.priority]}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <Tags p={p} />
                <span className="flex flex-wrap gap-1">
                  {p.pinned && <Chip tone="good">Pinned</Chip>}
                  {expired(p) && <Chip tone="bad">Expired</Chip>}
                  <Chip tone={statusTone[status]}>{status}</Chip>
                </span>
              </div>
              <h3 className="mt-2 font-semibold break-words">{p.title}</h3>
              <p className={note}>{classTitle(c)}. {status === 'Scheduled' ? `Goes out ${niceWhen(p.publishAt)}` : status === 'Draft' ? `Saved ${niceWhen(p.at)}` : `Published ${niceWhen(p.publishAt || p.at)}, dated ${niceDate(dateOf(p))}`}{p.edited && ', edited'}. {students.length} recipients.</p>
              {shown ? <div className="mt-3"><Content p={p} /></div> : <p className="mt-2 line-clamp-2 text-sm text-night/70">{p.body}</p>}
              {(status === 'Published' || status === 'Archived') && (
                <div className="mt-3 max-w-sm">
                  <p className="mb-1 text-xs font-medium">{seen.length} of {students.length} students viewed</p>
                  <Progress value={students.length ? Math.round((seen.length / students.length) * 100) : 0} label={`Views of ${p.title}`} />
                </div>
              )}
              {shown && (status === 'Published' || status === 'Archived') && (
                <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                  <p><strong>Viewed:</strong> {seen.map((s) => s.name).join(', ') || 'No one yet'}</p>
                  <p><strong>Not yet:</strong> {students.filter((s) => !p.views?.[s.id]).map((s) => s.name).join(', ') || 'Everyone has seen it'}</p>
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-4">
                <button type="button" className={link} aria-expanded={shown} onClick={() => setOpen(shown ? '' : p.id)}>{shown ? 'Hide details' : 'View details'}</button>
                <button type="button" className={link} onClick={() => setEditor({ classId: c.id, post: p })}>Edit</button>
                {status === 'Scheduled' && <button type="button" className={link} onClick={() => change(p, { publishAt: '', at: nowLocal(), date: nowLocal().slice(0, 10) })}>Publish now</button>}
                {status === 'Published' && <button type="button" className={link} onClick={() => change(p, { pinned: !p.pinned })}>{p.pinned ? 'Unpin' : 'Pin'}</button>}
                {status === 'Published' && <button type="button" className={link} onClick={() => change(p, { archived: true, pinned: false })}>Archive</button>}
                {status === 'Archived' && <button type="button" className={link} onClick={() => change(p, { archived: false })}>Restore</button>}
                {status === 'Published' && <a className={link} href={`/teacher/forum?new=${encodeURIComponent(p.title)}&class=${c.id}`}>Start a discussion</a>}
                <button type="button" className={link} onClick={() => remove(p)}>Delete</button>
              </div>
            </Card></li>
          )
        })}
      </ul>
      {!rows.length && <Empty>No {status.toLowerCase()} announcement{Object.values(f).some(Boolean) ? ' matches' : ''}.</Empty>}
    </div>
  )
}
