import { CheckCheck, ChevronDown, Flag, Megaphone, Paperclip, Pin, Search, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Content } from '../../../announcements/View'
import { CATEGORIES, dateOf } from '../../../announcements/model'
import { link } from '../../teacher/components/kit'
import { niceDate } from '../../teacher/lib/grades'
import { markRead, useMyAnnouncements } from '../components/myAnnouncements'
import { Button, Tabs, ring } from '../components/ui'

const control = `h-10 rounded-lg border border-night/10 bg-white px-3 text-sm text-night hover:border-night/25 ${ring}`
const looks = {
  Urgent: { icon: TriangleAlert, tile: 'bg-rotation-2/20', tag: 'bg-rotation-2/20' },
  Important: { icon: Flag, tile: 'bg-rotation-1/25', tag: 'bg-rotation-1/25' },
  Normal: { icon: Megaphone, tile: 'bg-night/5' },
}

function Notice({ row, shown, onToggle }) {
  const { c, p, read } = row
  const { icon: Icon, tile, tag } = looks[p.priority] ?? looks.Normal
  return (
    <li className={shown ? 'bg-night/2' : ''}>
      <button type="button" aria-expanded={shown} onClick={onToggle} className={`flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-night/3 sm:gap-4 sm:px-5 ${ring}`}>
        <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-lg text-night ${tile}`}><Icon size={17} /></span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            {!read && <span className="size-2 shrink-0 rounded-full bg-mint-deep"><span className="sr-only">New</span></span>}
            <span className={`break-words font-display tracking-tight ${read ? 'font-medium text-night/70' : 'font-bold'}`}>{p.title}</span>
            {p.pinned && <Pin size={13} className="shrink-0 text-night/45" aria-label="Pinned" />}
          </span>
          {!shown && <span className="mt-0.5 line-clamp-1 text-sm text-night/60">{p.body}</span>}
          <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-night/50">
            {tag && <span className={`rounded-md px-1.5 py-0.5 font-semibold text-night ${tag}`}>{p.priority}</span>}
            <span className="font-medium text-night/70">{c.subject}</span>
            <span>{p.by}</span>
            <span aria-hidden>·</span>
            <span>{p.category}</span>
            {p.attachments?.length > 0 && <span className="flex items-center gap-0.5"><Paperclip size={11} aria-hidden />{p.attachments.length}</span>}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-xs text-night/45 tabular-nums">
          <span className="max-sm:hidden">{niceDate(dateOf(p))}</span>
          <ChevronDown size={16} aria-hidden className={`transition-transform duration-200 ${shown ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {shown && <div className="px-4 pb-5 sm:pr-5 sm:pl-19"><p className="mb-2 text-xs text-night/45 sm:hidden">{niceDate(dateOf(p))}</p><Content p={p} /></div>}
    </li>
  )
}

export default function Announcements() {
  const { list, unread, classes } = useMyAnnouncements()
  const [asked] = useState(() => new URLSearchParams(window.location.search).get('item') ?? '')
  const [open, setOpen] = useState(asked)
  const [f, setF] = useState({ search: '', classId: '', category: '', from: '', to: '', read: '' })
  const set = (patch) => setF((x) => ({ ...x, ...patch }))

  useEffect(() => { markRead(list.filter((r) => r.p.id === asked)) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const rows = list.filter(({ c, p, read }) => (!f.classId || c.id === f.classId) && (!f.category || p.category === f.category) && (!f.from || dateOf(p) >= f.from) && (!f.to || dateOf(p) <= f.to)
    && (!f.read || !read || p.id === open) && `${p.title} ${p.body}`.toLowerCase().includes(f.search.toLowerCase()))
  /* grouped by priority, so a notice does not jump elsewhere when it is opened */
  const groups = [
    ['Urgent and important', rows.filter((r) => r.p.priority !== 'Normal')],
    ['General', rows.filter((r) => r.p.priority === 'Normal')],
  ].filter(([, items]) => items.length)
  const toggle = (r) => { setOpen(open === r.p.id ? '' : r.p.id); markRead([r]) }

  return (
    <div className="space-y-4">
      <div className="-mt-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-night/55">{unread.length ? `${unread.length} unread from your classes` : 'You are up to date.'}</p>
        <Button variant="light" disabled={!unread.length} onClick={() => markRead(list)}><CheckCheck size={15} aria-hidden /> Mark all as read</Button>
      </div>

      <section aria-label="Filters" className="space-y-3 rounded-2xl border border-night/8 bg-white p-3 shadow-sm shadow-night/5">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-52 flex-1">
            <Search size={15} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-night/40" />
            <input type="search" aria-label="Search announcements" placeholder="Search announcements" value={f.search} onChange={(e) => set({ search: e.target.value })} className={`${control} w-full pl-9`} />
          </label>
          <select aria-label="Class" value={f.classId} onChange={(e) => set({ classId: e.target.value })} className={`${control} max-w-full`}>
            <option value="">All classes</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.subject}</option>)}
          </select>
          <select aria-label="Category" value={f.category} onChange={(e) => set({ category: e.target.value })} className={`${control} max-w-full`}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex"><Tabs label="Read state" value={f.read} onChange={(v) => set({ read: v })} options={[['', 'All'], ['unread', 'Unread']]} /></div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-night/55">
            {Object.values(f).some(Boolean) && <button type="button" className={link} onClick={() => set({ search: '', classId: '', category: '', from: '', to: '', read: '' })}>Clear filters</button>}
            {[['from', 'From'], ['to', 'To']].map(([key, label]) => <label key={key} className="flex items-center gap-2">{label}<input type="date" value={f[key]} onChange={(e) => set({ [key]: e.target.value })} className={`${control} w-38`} /></label>)}
          </div>
        </div>
      </section>

      {groups.map(([title, items]) => (
        <section key={title} aria-label={title} className="overflow-hidden rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5">
          <h2 className="flex items-center justify-between border-b border-night/8 px-5 py-3 font-display text-sm font-bold tracking-tight">{title}<span className="text-xs font-medium text-night/45">{items.length}</span></h2>
          <ul className="divide-y divide-night/8">
            {items.map((r) => <Notice key={r.p.id} row={r} shown={open === r.p.id} onToggle={() => toggle(r)} />)}
          </ul>
        </section>
      ))}
      {!rows.length && <p className="rounded-2xl border border-night/8 bg-white p-5 text-sm text-night/60">{list.length ? 'No announcement matches.' : 'No announcements for your classes yet.'}</p>}
    </div>
  )
}
