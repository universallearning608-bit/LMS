/* The student's side of course materials: what each class has published, opened one item at a time.
   Reads and writes the faculty portal's saved data in this browser. Replace with API calls later. */
import { ArrowRight, ChevronLeft, CircleCheck, Lock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, Progress, Tabs, ring } from '../components/ui'
import { ICONS } from '../../../content/icons'
import { TYPES, completion, liveItems, lockedBy, record } from '../../../content/model'
import Viewer from '../../../content/Viewer'
import { nowLocal } from '../../teacher/lib/grades'
import { readFile, updateClass, useData } from '../../teacher/services/teacherApi'
import { student } from '../data'

const files = { read: readFile }
const link = `text-sm font-medium text-night/70 underline underline-offset-4 hover:text-night ${ring}`
const mine = (c) => c.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === student.register.toLowerCase())

export default function Learn() {
  const { classes } = useData()
  const list = classes.filter((c) => c.status === 'published' && mine(c))
  const [query] = useState(() => new URLSearchParams(window.location.search))
  const [classId, setClassId] = useState(() => query.get('class') ?? list.find((c) => c.code === query.get('code'))?.id ?? '')
  const [itemId, setItemId] = useState(() => query.get('item') ?? '')
  const cls = list.find((c) => c.id === classId) ?? list[0]

  const go = (nextClass, item = '') => {
    setClassId(nextClass)
    setItemId(item)
    window.history.replaceState(null, '', `?class=${nextClass}${item ? `&item=${item}` : ''}`)
    window.scrollTo(0, 0)
  }

  if (!cls) return <p className="rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55">Your teachers have not published anything for you yet.</p>

  const sid = mine(cls).id
  const modules = cls.modules.filter((m) => liveItems(m).length)
  const all = modules.flatMap((m) => liveItems(m).map((item) => ({ m, item, lock: lockedBy(cls, m, item, sid) })))
  const open = all.find((x) => x.item.id === itemId && !x.lock)
  if (open) return <Item key={open.item.id} cls={cls} sid={sid} entry={open} all={all} go={go} />

  const progress = completion(cls, sid)
  const next = all.find((x) => !x.lock && !record(cls, sid, x.item.id)?.done)
  return (
    <div className="space-y-3">
      {list.length > 1 && <Tabs label="Class" value={cls.id} onChange={(id) => go(id)} options={list.map((c) => [c.id, c.subject])} />}

      <section aria-label="Your progress" className="rounded-3xl bg-night px-5 py-4 text-ink">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-mint">{cls.code}, {progress.done} of {progress.total} completed</p>
            <h2 className="font-display text-xl font-semibold tracking-tight">{next ? next.item.title : all.length ? 'You are up to date' : cls.subject}</h2>
          </div>
          {next && <Button variant="mint" onClick={() => go(cls.id, next.item.id)}>Continue <ArrowRight size={15} aria-hidden /></Button>}
        </div>
        <div className="mt-3"><Progress value={progress.percent} label="Course progress" bar="bg-mint" track="bg-white/12" /></div>
      </section>

      {modules.map((m, i) => {
        const topics = m.topics ?? []
        const items = all.filter((x) => x.m === m)
        const done = items.filter((x) => record(cls, sid, x.item.id)?.done).length
        return (
          <div key={m.id}>
            {m.unit && m.unit !== modules[i - 1]?.unit && <h3 className="mt-4 mb-2 text-sm font-semibold text-night/55">{m.unit}</h3>}
            <Card>
              <div className="flex items-baseline justify-between gap-3">
                <div><p className="text-sm text-night/55">{m.week}</p><h4 className="font-display text-lg font-semibold tracking-tight">{m.title}</h4></div>
                <p className="text-sm text-night/55 tabular-nums">{done} of {items.length}</p>
              </div>
              {[...topics, { id: '', title: '' }].map((t) => {
                const rows = items.filter((x) => (topics.some((y) => y.id === x.item.topic) ? x.item.topic : '') === t.id)
                if (!rows.length) return null
                return (
                  <div key={t.id} className="mt-3">
                    {t.title && <h5 className="border-b border-night/10 pb-1 text-sm font-semibold">{t.title}</h5>}
                    <ul className="divide-y divide-night/8">
                      {rows.map(({ item, lock }) => {
                        const Icon = ICONS[item.type]
                        const r = record(cls, sid, item.id)
                        return (
                          <li key={item.id}>
                            <button type="button" disabled={Boolean(lock)} onClick={() => go(cls.id, item.id)} className={`flex w-full items-center gap-3 py-3 text-left disabled:opacity-55 ${ring}`}>
                              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-night/5">{lock ? <Lock size={16} aria-hidden /> : <Icon size={17} aria-hidden />}</span>
                              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.title}</span><span className="block truncate text-xs text-night/55">{lock || TYPES[item.type].label}</span></span>
                              {r?.done ? <CircleCheck size={19} className="shrink-0 text-mint-deep" aria-label="Completed" /> : !lock && <span className="text-xs text-night/45">{r?.opened ? 'In progress' : 'New'}</span>}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })}
            </Card>
          </div>
        )
      })}
      {!modules.length && <p className="py-10 text-center text-sm text-night/55">Nothing has been published for this class yet.</p>}
    </div>
  )
}

function Item({ cls, sid, entry, all, go }) {
  const { item, m } = entry
  const value = record(cls, sid, item.id)
  const save = (patch) => updateClass(cls.id, (c) => {
    c.progress ??= {}
    c.progress[sid] ??= {}
    c.progress[sid][item.id] = { ...c.progress[sid][item.id], opened: true, at: nowLocal(), ...patch }
  })
  useEffect(() => { save({}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const next = all[all.indexOf(entry) + 1]
  const peers = item.type === 'discussion' && item.kind !== 'reflection'
    ? cls.students.filter((s) => s.id !== sid && cls.progress?.[s.id]?.[item.id]?.response).map((s) => ({ name: s.name, text: cls.progress[s.id][item.id].response }))
    : []

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <button type="button" onClick={() => go(cls.id)} className={`inline-flex items-center gap-1 ${link}`}><ChevronLeft size={15} aria-hidden /> {cls.subject}</button>
      <div>
        <p className="text-sm text-night/55">{m.title}. {TYPES[item.type].label}</p>
        <h2 className="font-display text-2xl font-semibold tracking-tight">{item.title}</h2>
      </div>
      <Viewer item={item} value={value} onSave={save} files={files} peers={peers} />
      {next && (
        <div className="flex items-center justify-between gap-3 border-t border-night/10 pt-4">
          <p className="min-w-0 text-sm"><span className="block text-night/55">Up next</span><span className="block truncate font-semibold">{next.item.title}</span></p>
          <Button variant="light" disabled={Boolean(next.lock)} title={next.lock} onClick={() => go(cls.id, next.item.id)}>{next.lock ? <Lock size={14} aria-hidden /> : null} Next <ArrowRight size={15} aria-hidden /></Button>
        </div>
      )}
    </div>
  )
}
