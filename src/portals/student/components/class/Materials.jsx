/* A class's published materials, unit by unit and topic by topic, and the viewer for one of them.
   What the student opens and finishes is saved on the class, where the educator sees it. */
import { ArrowRight, ChevronLeft, CircleCheck, Lock, PlayCircle, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ICONS } from '../../../../content/icons'
import { TYPES, record } from '../../../../content/model'
import Viewer from '../../../../content/Viewer'
import { niceDate, nowLocal } from '../../../teacher/lib/grades'
import { readFile, updateClass } from '../../../teacher/services/teacherApi'
import { unitTree } from '../../services/learning'
import { Button, ring } from '../ui'

const files = { read: readFile }
const empty = 'rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55'

/* each kind of material keeps one colour, so it can be spotted without reading */
const KIND = { note: 'bg-rotation-1/25', video: 'bg-night text-mint', resource: 'bg-rotation-3/25', activity: 'bg-rotation-4/20', discussion: 'bg-mint/30' }

export default function Materials({ entry, itemId, open, marked }) {
  const { cls, sid, items } = entry
  const [type, setType] = useState('all')
  const [query, setQuery] = useState('')
  const chosen = items.find((x) => x.item.id === itemId && !x.lock)
  if (chosen) return <Item key={chosen.item.id} cls={cls} sid={sid} row={chosen} all={items} open={open} />

  const found = ({ item }) => (type === 'all' || item.type === type) && item.title.toLowerCase().includes(query.trim().toLowerCase())
  const filtering = type !== 'all' || query.trim() !== ''
  const units = unitTree(cls, sid)
    .map((u, i) => ({ ...u, n: i + 1, all: u.topics.flatMap((t) => t.rows), topics: u.topics.map((t) => ({ ...t, rows: t.rows.filter(found) })).filter((t) => t.rows.length) }))
    .filter((u) => !filtering || u.topics.length)
  const recordings = type === 'all' || type === 'video' ? cls.sessions.filter((s) => s.recording && s.status !== 'cancelled' && (s.title || s.type || '').toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => b.date.localeCompare(a.date)) : []
  const kinds = Object.keys(TYPES).filter((k) => items.some((x) => x.item.type === k))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Kind of material" className="flex max-w-full gap-2 overflow-x-auto py-1">
          {[['all', 'Everything', items.length], ...kinds.map((k) => [k, TYPES[k].short, items.filter((x) => x.item.type === k).length])].map(([k, name, n]) => {
            const Icon = ICONS[k]
            return <button key={k} type="button" aria-pressed={type === k} onClick={() => setType(k)} className={`flex h-10 shrink-0 items-center gap-2 rounded-xl border border-night/10 bg-white px-3.5 text-sm text-night/65 aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>{Icon && <Icon size={15} aria-hidden />}{name}<span className="text-xs tabular-nums opacity-60">{n}</span></button>
          })}
        </div>
        <label className="ml-auto flex h-10 items-center gap-2 rounded-xl border border-night/10 bg-white px-3 focus-within:border-night max-sm:w-full sm:w-64">
          <Search size={15} aria-hidden className="text-night/45" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search materials" aria-label="Search materials" className="w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
        </label>
      </div>

      {units.map((u) => (
        <section key={u.title} aria-label={u.title}>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-night/10 pb-2">
            <h3 className="font-display text-lg font-semibold tracking-tight"><span className="mr-2 text-night/30 tabular-nums">{String(u.n).padStart(2, '0')}</span>{u.title}</h3>
            {u.all.length > 0 && <p className="text-xs text-night/55 tabular-nums">{u.all.filter((x) => x.r?.done).length} of {u.all.length} done</p>}
          </div>
          {!u.all.length && <p className="text-sm text-night/55">No materials published for this unit yet.</p>}
          {u.topics.map((t) => (
            <div key={t.title} className="mt-3">
              <h4 className="mb-2 text-xs font-semibold text-night/55">{t.title}</h4>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {t.rows.map(({ item, lock, r }) => {
                  const Icon = lock ? Lock : ICONS[item.type]
                  const fresh = !lock && marked.includes(item.id) && !r?.opened
                  return (
                    <li key={item.id}>
                      <button type="button" disabled={Boolean(lock)} onClick={() => open('materials', item.id)} className={`flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-white text-left transition-shadow hover:shadow-lg hover:shadow-night/8 disabled:opacity-55 disabled:hover:shadow-none ${fresh ? 'border-rotation-2' : 'border-night/8'} ${ring}`}>
                        <span aria-hidden className={`relative grid h-20 w-full place-items-center ${lock ? 'bg-night/6' : KIND[item.type]}`}>
                          <Icon size={28} strokeWidth={1.5} />
                          {fresh && <span className="absolute top-2 right-2 rounded-full bg-rotation-2 px-2 py-0.5 text-[10px] font-bold text-night">New</span>}
                        </span>
                        <span className="flex flex-1 flex-col gap-2 p-3.5">
                          <span className="text-sm leading-snug font-semibold">{item.title}</span>
                          <span className="mt-auto flex items-center justify-between gap-2 text-xs text-night/55">
                            <span className="min-w-0 truncate">{lock || TYPES[item.type].label}</span>
                            {fresh ? <span className="sr-only">New</span> : r?.done ? <CircleCheck size={17} className="shrink-0 text-mint-deep" aria-label="Completed" /> : !lock && <span className="shrink-0 font-medium">{r?.opened ? 'In progress' : 'Not started'}</span>}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </section>
      ))}
      {recordings.length > 0 && (
        <section aria-label="Class recordings">
          <h3 className="mb-3 border-b border-night/10 pb-2 font-display text-lg font-semibold tracking-tight">Class recordings</h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {recordings.map((s) => <li key={s.id}><a href={s.recording} target="_blank" rel="noreferrer" className={`flex items-center gap-3 rounded-2xl bg-night p-3 text-sm text-ink ${ring}`}><span className="grid h-12 w-16 shrink-0 place-items-center rounded-xl bg-ink/10"><PlayCircle size={20} aria-hidden className="text-mint" /></span><span className="min-w-0"><span className="block truncate font-semibold">{s.title || s.type}</span><span className="block text-xs text-ink/55">{niceDate(s.date)}</span></span></a></li>)}
          </ul>
        </section>
      )}
      {!units.length && !recordings.length && <p className={empty}>{filtering ? 'Nothing matches.' : 'Nothing has been published for this class yet.'}</p>}
    </div>
  )
}

function Item({ cls, sid, row, all, open }) {
  const { item, m } = row
  const value = record(cls, sid, item.id)
  /* an archived class can still be read; nothing is written to it */
  const save = (patch) => cls.status !== 'archived' && updateClass(cls.id, (c) => {
    c.progress ??= {}
    c.progress[sid] ??= {}
    c.progress[sid][item.id] = { ...c.progress[sid][item.id], opened: true, at: nowLocal(), ...patch }
  })
  useEffect(() => { save({}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const next = all[all.indexOf(row) + 1]
  /* with a server, a student's copy of the class holds no classmates: their replies come separately */
  const peers = cls.peers ? cls.peers[item.id] ?? [] : item.type === 'discussion' && item.kind !== 'reflection'
    ? cls.students.filter((s) => s.id !== sid && cls.progress?.[s.id]?.[item.id]?.response).map((s) => ({ name: s.name, text: cls.progress[s.id][item.id].response }))
    : []

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <button type="button" onClick={() => open('materials')} className={`inline-flex items-center gap-1 text-sm font-medium text-night/70 underline underline-offset-4 ${ring}`}><ChevronLeft size={15} aria-hidden /> All materials</button>
      <div>
        <p className="text-sm text-night/55">{m.unit ? `${m.unit}, ` : ''}{m.title}. {TYPES[item.type].label}</p>
        <h3 className="font-display text-2xl font-semibold tracking-tight">{item.title}</h3>
      </div>
      <Viewer item={item} value={value} onSave={save} files={files} peers={peers} />
      {next && (
        <div className="flex items-center justify-between gap-3 border-t border-night/10 pt-4">
          <p className="min-w-0 text-sm"><span className="block text-night/55">Up next</span><span className="block truncate font-semibold">{next.item.title}</span></p>
          <Button variant="light" disabled={Boolean(next.lock)} title={next.lock} onClick={() => open('materials', next.item.id)}>{next.lock ? <Lock size={14} aria-hidden /> : null} Next <ArrowRight size={15} aria-hidden /></Button>
        </div>
      )}
    </div>
  )
}
