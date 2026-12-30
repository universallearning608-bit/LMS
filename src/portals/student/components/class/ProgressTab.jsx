import { TYPES } from '../../../../content/model'
import { niceWhen } from '../../../teacher/lib/grades'
import { unitTree } from '../../services/learning'
import { Button, Card, Heading, Progress, ring } from '../ui'

const link = `font-medium underline underline-offset-4 ${ring}`
const note = 'text-sm text-night/55'

export default function ProgressTab({ entry, open, deadlines }) {
  const { cls, sid, items, progress, resume } = entry
  const started = items.filter((x) => x.r?.opened && !x.r.done)
  const fresh = items.filter((x) => !x.r?.opened && !x.r?.done)
  const units = unitTree(cls, sid).map((u) => ({ title: u.title, rows: u.topics.flatMap((t) => t.rows) })).filter((u) => u.rows.length)
  const row = (x) => <li key={x.item.id} className="flex justify-between gap-3 py-2">{x.lock ? <span className="text-night/55">{x.item.title}<span className="block text-xs">{x.lock}</span></span> : <button type="button" className={`text-left ${link}`} onClick={() => open('materials', x.item.id)}>{x.item.title}</button>}<span className="shrink-0 text-xs text-night/50">{TYPES[x.item.type].label}</span></li>

  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[['Lessons completed', progress.done], ['In progress', started.length], ['Not started', fresh.length], ['Course completion', `${progress.percent}%`]].map(([k, v]) => <div key={k} className="flex flex-col-reverse rounded-3xl border border-night/6 bg-white p-4"><dt className={note}>{k}</dt><dd className="font-display text-3xl font-semibold tabular-nums">{v}</dd></div>)}
      </dl>
      <Card>
        <Heading>Where you left off</Heading>
        <p className="text-sm">{resume.last ? <>Last opened <strong>{resume.last.item.title}</strong>, {niceWhen(resume.last.r.at)}</> : 'You have not opened a lesson yet.'}</p>
        {resume.item && <Button className="mt-3" onClick={() => open('materials', resume.item.id)}>Resume: {resume.item.title}</Button>}
      </Card>
      {units.length > 0 && (
        <Card>
          <Heading>By unit</Heading>
          <ul className="space-y-3">{units.map((u) => { const done = u.rows.filter((x) => x.r?.done).length; return <li key={u.title}><p className="mb-1 flex justify-between gap-3 text-sm"><span>{u.title}</span><span className="text-night/55 tabular-nums">{done} of {u.rows.length}</span></p><Progress value={(done / u.rows.length) * 100} label={u.title} /></li> })}</ul>
        </Card>
      )}
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <Card><Heading>Lessons in progress</Heading><ul className="divide-y divide-night/8 text-sm">{started.map(row)}</ul>{!started.length && <p className={note}>None.</p>}</Card>
        <Card>
          <Heading>Pending activities</Heading>
          <ul className="divide-y divide-night/8 text-sm">
            {deadlines.map((x) => <li key={x.key} className="flex justify-between gap-3 py-2"><a className={link} href={x.href}>{x.title}</a><span className="shrink-0 text-xs text-night/50">{x.kind}</span></li>)}
            {fresh.map(row)}
          </ul>
          {!deadlines.length && !fresh.length && <p className={note}>Nothing pending.</p>}
        </Card>
      </div>
    </div>
  )
}
