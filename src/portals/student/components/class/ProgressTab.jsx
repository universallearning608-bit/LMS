/* A report on one class: how far along, a square for every lesson, and what to do next. */
import { ArrowRight, Lock, Play } from 'lucide-react'
import { TYPES } from '../../../../content/model'
import { niceWhen } from '../../../teacher/lib/grades'
import { unitTree } from '../../services/learning'
import { Button, ring } from '../ui'

const link = `font-medium underline underline-offset-4 ${ring}`
const panel = 'rounded-3xl border border-night/8 bg-white p-5 sm:p-6'
const title = 'font-display text-lg font-semibold tracking-tight'
const stateOf = (x) => (x.r?.done ? 'done' : x.lock ? 'locked' : x.r?.opened ? 'started' : 'new')
const STATES = [['done', 'Completed', 'bg-night'], ['started', 'In progress', 'bg-mint'], ['new', 'Not started', 'bg-night/10'], ['locked', 'Locked', 'border border-dashed border-night/30']]

export default function ProgressTab({ entry, open, deadlines }) {
  const { cls, sid, items, progress, resume } = entry
  const count = (k) => items.filter((x) => stateOf(x) === k).length
  const units = unitTree(cls, sid).map((u) => ({ title: u.title, rows: u.topics.flatMap((t) => t.rows) })).filter((u) => u.rows.length)
  const next = items.filter((x) => !x.r?.done && !x.lock).slice(0, 5)
  const later = items.filter((x) => !x.r?.done).length - next.length

  return (
    <div className="space-y-4">
      <section aria-label="Course completion" className={panel}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <p><span className="font-display text-6xl leading-none font-bold tracking-tight tabular-nums">{progress.percent}<span className="text-3xl text-night/35">%</span></span><span className="mt-1 block text-sm text-night/55">Course completion, {progress.done} of {progress.total} lessons</span></p>
          {resume.item && cls.status !== 'archived' && (
            <div className="max-w-full">
              <p className="mb-2 text-xs text-night/55">{resume.last ? `Last opened ${resume.last.item.title}, ${niceWhen(resume.last.r.at)}` : 'You have not opened a lesson yet.'}</p>
              <Button className="max-w-full" onClick={() => open('materials', resume.item.id)}><Play size={13} fill="currentColor" aria-hidden /> <span className="truncate">Resume: {resume.item.title}</span></Button>
            </div>
          )}
        </div>
        <div aria-hidden className="mt-5 flex h-3 gap-0.5 overflow-hidden rounded-full">
          {STATES.map(([k, , color]) => count(k) > 0 && <span key={k} className={k === 'locked' ? 'bg-night/5' : color} style={{ flexGrow: count(k) }} />)}
        </div>
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
          {STATES.map(([k, name, color]) => (k !== 'locked' || count(k) > 0) && <div key={k} className="flex items-center gap-2 text-sm"><span aria-hidden className={`size-3 rounded ${color}`} /><dt className="text-night/55">{name}</dt><dd className="font-semibold tabular-nums">{count(k)}</dd></div>)}
        </dl>
      </section>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section aria-label="By unit" className={panel}>
          <h3 className={title}>Lesson map</h3>
          <p className="text-xs text-night/50">One square for each lesson. Select a square to open it.</p>
          {!units.length && <p className="mt-3 text-sm text-night/55">No lessons published yet.</p>}
          <ul className="mt-4 space-y-4">
            {units.map((u) => {
              const done = u.rows.filter((x) => x.r?.done).length
              return (
                <li key={u.title}>
                  <p className="mb-2 flex justify-between gap-3 text-sm"><span className="font-medium">{u.title}</span><span className="shrink-0 text-night/55 tabular-nums">{done} of {u.rows.length}</span></p>
                  <div className="flex flex-wrap gap-1.5">
                    {u.rows.map((x) => {
                      const k = stateOf(x)
                      const name = `${x.item.title}: ${STATES.find(([s]) => s === k)[1]}`
                      return <button key={x.item.id} type="button" disabled={Boolean(x.lock)} title={name} aria-label={name} onClick={() => open('materials', x.item.id)} className={`grid size-8 place-items-center rounded-lg ${STATES.find(([s]) => s === k)[2]} ${x.lock ? '' : 'hover:ring-2 hover:ring-night/30'} ${ring}`}>{k === 'locked' && <Lock size={12} aria-hidden />}</button>
                    })}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <section aria-label="Pending activities" className={panel}>
          <h3 className={title}>Pending activities</h3>
          {!deadlines.length && !next.length && <p className="mt-3 text-sm text-night/55">Nothing pending.</p>}
          {deadlines.length > 0 && (
            <ul className="mt-3 space-y-2">
              {deadlines.map((x) => <li key={x.key} className="rounded-2xl border-l-4 border-rotation-2 bg-rotation-2/10 px-4 py-3 text-sm"><a className={link} href={x.href}>{x.title}</a><span className="block text-xs text-night/55">{x.kind}, due {niceWhen(x.at)}</span></li>)}
            </ul>
          )}
          <ol className="mt-3 divide-y divide-night/8">
            {next.map((x, i) => (
              <li key={x.item.id}>
                <button type="button" onClick={() => open('materials', x.item.id)} className={`flex w-full items-center gap-3 py-3 text-left ${ring}`}>
                  <span aria-hidden className="w-5 font-display text-lg font-bold text-night/25 tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{x.item.title}</span><span className="block text-xs text-night/50">{TYPES[x.item.type].label}{x.r?.opened ? ', in progress' : ''}</span></span>
                  <ArrowRight size={15} aria-hidden className="shrink-0 text-night/35" />
                </button>
              </li>
            ))}
          </ol>
          {later > 0 && <button type="button" onClick={() => open('materials')} className={`mt-2 text-sm ${link}`}>{later} more in learning materials</button>}
        </section>
      </div>
    </div>
  )
}
