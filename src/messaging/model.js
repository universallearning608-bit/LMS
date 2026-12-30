/* One-to-one conversations. data.threads[studentRecordId] = [{from, text, at, files, read, seen}].
   from 'me' is the teacher and 'them' the student; `read` is the teacher having read it, `seen` the student. */
import { uid } from '../content/model'
import { nowLocal, today } from '../portals/teacher/lib/grades'

/* a student has one record per class, so a conversation gathers the threads of all of them */
export const conversation = (threads, ids) => [...new Set(ids)].flatMap((id) => (threads[id] ?? []).map((m, i) => ({ ...m, key: m.id ?? `${id}-${i}` }))).sort((a, b) => a.at.localeCompare(b.at))

export const newMessage = (from, text, files) => ({ id: uid(), from, text, files, at: nowLocal(), ...(from === 'me' ? { read: true, seen: false } : { read: false }) })

export const initials = (name) => name.replace(/^(Dr|Prof|Ms|Mr)\. /, '').split(' ').map((w) => w[0]).slice(0, 2).join('')
const hash = (s) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)
/* made-up presence */
export const presence = (id) => (hash(id) % 3 === 0 ? { online: true, text: 'Online' } : { online: false, text: `Offline, last seen ${['10 minutes ago', '1 hour ago', 'today at 9:15 am', 'yesterday'][hash(id) % 4]}` })

export const dayLabel = (at) => {
  const date = at.slice(0, 10)
  const before = new Date(); before.setDate(before.getDate() - 1)
  if (date === today()) return 'Today'
  if (date === before.toLocaleDateString('en-CA')) return 'Yesterday'
  return new Date(`${date}T12:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}
export const clock = (at) => new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const listTime = (at) => (!at ? '' : at.slice(0, 10) === today() ? clock(at) : dayLabel(at) === 'Yesterday' ? 'Yesterday' : new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }))
export const preview = (m) => m.text || (m.files?.length ? `Attachment: ${m.files[0].name}` : '')
/* the oldest date the "Recent" filter keeps */
export const today7 = () => { const d = new Date(); d.setDate(d.getDate() - 7); return d.toLocaleDateString('en-CA') }
