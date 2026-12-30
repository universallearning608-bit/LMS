/* A class's published materials, unit by unit and topic by topic, and the viewer for one of them.
   What the student opens and finishes is saved on the class, where the educator sees it. */
import { ArrowRight, ChevronLeft, CircleCheck, Lock, PlayCircle } from 'lucide-react'
import { useEffect } from 'react'
import { ICONS } from '../../../../content/icons'
import { TYPES, record } from '../../../../content/model'
import Viewer from '../../../../content/Viewer'
import { niceDate, nowLocal } from '../../../teacher/lib/grades'
import { readFile, updateClass } from '../../../teacher/services/teacherApi'
import { unitTree } from '../../services/learning'
import { Button, Card, ring } from '../ui'

const files = { read: readFile }
const empty = 'rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55'

export default function Materials({ entry, itemId, open, marked }) {
  const { cls, sid, items } = entry
  const chosen = items.find((x) => x.item.id === itemId && !x.lock)
  if (chosen) return <Item key={chosen.item.id} cls={cls} sid={sid} row={chosen} all={items} open={open} />

  const units = unitTree(cls, sid)
  const recordings = cls.sessions.filter((s) => s.recording && s.status !== 'cancelled').sort((a, b) => b.date.localeCompare(a.date))
  return (
    <div className="space-y-3">
      {units.map((u) => {
        const rows = u.topics.flatMap((t) => t.rows)
        return (
          <Card key={u.title}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-lg font-semibold tracking-tight">{u.title}</h3>
              {rows.length > 0 && <p className="shrink-0 text-sm text-night/55 tabular-nums">{rows.filter((x) => x.r?.done).length} of {rows.length} done</p>}
            </div>
            {!rows.length && <p className="mt-1 text-sm text-night/55">No materials published for this unit yet.</p>}
            {u.topics.map((t) => (
              <div key={t.title} className="mt-3 border-l-2 border-night/10 pl-3 sm:pl-4">
                <h4 className="text-sm font-semibold">{t.title}</h4>
                <ul className="divide-y divide-night/8">
                  {t.rows.map(({ item, lock, r }) => {
                    const Icon = ICONS[item.type]
                    return (
                      <li key={item.id}>
                        <button type="button" disabled={Boolean(lock)} onClick={() => open('materials', item.id)} className={`flex w-full items-center gap-3 py-3 text-left disabled:opacity-55 ${ring}`}>
                          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-night/5">{lock ? <Lock size={16} aria-hidden /> : <Icon size={17} aria-hidden />}</span>
                          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.title}</span><span className="block truncate text-xs text-night/55">{lock || TYPES[item.type].label}</span></span>
                          {marked.includes(item.id) && !r?.opened ? <span className="shrink-0 rounded-full bg-rotation-2 px-2 py-0.5 text-[11px] font-bold text-night">New</span> : r?.done ? <CircleCheck size={19} className="shrink-0 text-mint-deep" aria-label="Completed" /> : !lock && <span className="shrink-0 text-xs text-night/45">{r?.opened ? 'In progress' : 'Not started'}</span>}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </Card>
        )
      })}
      {recordings.length > 0 && (
        <Card>
          <h3 className="font-display text-lg font-semibold tracking-tight">Class recordings</h3>
          <ul className="divide-y divide-night/8">
            {recordings.map((s) => <li key={s.id}><a href={s.recording} target="_blank" rel="noreferrer" className={`flex items-center gap-3 py-3 text-sm ${ring}`}><PlayCircle size={18} aria-hidden /><span><span className="block font-semibold">{s.title || s.type}</span><span className="block text-xs text-night/55">{niceDate(s.date)}</span></span></a></li>)}
          </ul>
        </Card>
      )}
      {!units.length && !recordings.length && <p className={empty}>Nothing has been published for this class yet.</p>}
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
  const peers = item.type === 'discussion' && item.kind !== 'reflection'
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
