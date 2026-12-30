import { Check, Paperclip, Pin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Content, Tags, accent } from '../../../announcements/View'
import { CATEGORIES, dateOf } from '../../../announcements/model'
import { Chip, Pick, Search, field, link } from '../../teacher/components/kit'
import { niceDate } from '../../teacher/lib/grades'
import { markRead, useMyAnnouncements } from '../components/myAnnouncements'
import { Button, ring } from '../components/ui'

export default function Announcements() {
  const { list, unread, classes } = useMyAnnouncements()
  const [asked] = useState(() => new URLSearchParams(window.location.search).get('item') ?? '')
  const [open, setOpen] = useState(asked)
  const [f, setF] = useState({ search: '', classId: '', category: '', from: '', to: '', read: '' })
  const set = (patch) => setF((x) => ({ ...x, ...patch }))

  useEffect(() => { markRead(list.filter((r) => r.p.id === asked)) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const rows = list.filter(({ c, p, read }) => (!f.classId || c.id === f.classId) && (!f.category || p.category === f.category) && (!f.from || dateOf(p) >= f.from) && (!f.to || dateOf(p) <= f.to)
    && (!f.read || !read) && `${p.title} ${p.body}`.toLowerCase().includes(f.search.toLowerCase()))
  /* unread urgent and important notices come first */
  const rank = (r) => (r.read ? 0 : { Urgent: 2, Important: 1 }[r.p.priority] ?? 0)
  const sorted = [...rows].sort((a, b) => rank(b) - rank(a))
  const toggle = (r) => { setOpen(open === r.p.id ? '' : r.p.id); markRead([r]) }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm text-night/60">{unread.length ? `${unread.length} unread` : 'You are up to date.'}</p>
        <Button variant="light" disabled={!unread.length} onClick={() => markRead(list)}><Check size={15} aria-hidden /> Mark all as read</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Search value={f.search} onChange={(v) => set({ search: v })} label="Search announcements" />
        <Pick label="Class" value={f.classId} onChange={(v) => set({ classId: v })} options={[['', 'All classes'], ...classes.map((c) => [c.id, c.subject])]} />
        <Pick label="Category" value={f.category} onChange={(v) => set({ category: v })} options={[['', 'All categories'], ...CATEGORIES.map((c) => [c, c])]} />
        <Pick label="Read state" value={f.read} onChange={(v) => set({ read: v })} options={[['', 'Read and unread'], ['unread', 'Unread only']]} />
        {[['from', 'From'], ['to', 'To']].map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm">{label}<input type="date" value={f[key]} onChange={(e) => set({ [key]: e.target.value })} className={`${field} !mt-0 !w-40`} /></label>)}
        {Object.values(f).some(Boolean) && <button type="button" className={link} onClick={() => set({ search: '', classId: '', category: '', from: '', to: '', read: '' })}>Clear filters</button>}
      </div>

      <ul className="space-y-3">
        {sorted.map((r) => {
          const { c, p, read } = r
          const shown = open === p.id
          return (
            <li key={p.id} className={`rounded-3xl border border-night/8 bg-white ${accent[p.priority]}`}>
              <button type="button" aria-expanded={shown} onClick={() => toggle(r)} className={`block w-full rounded-3xl p-5 text-left ${ring}`}>
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <Tags p={p} />
                  <span className="flex items-center gap-2">{p.pinned && <Pin size={14} aria-label="Pinned" />}{!read && <Chip tone="good">New</Chip>}</span>
                </span>
                <span className={`mt-2 block break-words ${read ? 'font-medium' : 'font-semibold'}`}>{p.title}</span>
                <span className="block text-xs text-night/55">{c.subject}, {p.by}, {niceDate(dateOf(p))}{p.attachments?.length > 0 && <><Paperclip size={11} className="mr-0.5 ml-2 inline" aria-hidden />{p.attachments.length}</>}</span>
                {!shown && <span className="mt-1 line-clamp-2 text-sm text-night/70">{p.body}</span>}
              </button>
              {shown && <div className="px-5 pb-5"><Content p={p} /></div>}
            </li>
          )
        })}
      </ul>
      {!sorted.length && <p className="rounded-3xl border border-night/8 bg-white p-5 text-sm text-night/60">{list.length ? 'No announcement matches.' : 'No announcements for your classes yet.'}</p>}
    </div>
  )
}
