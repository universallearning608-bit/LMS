/* Who has opened and finished what, and marking for written answers. */
import { useState } from 'react'
import { Progress } from '../../../../components/portal/ui'
import { completion, liveItems, record } from '../../../../content/model'
import { active, niceWhen } from '../../lib/grades'
import Panel from './Panel'
import { Chip, Empty, Stats, Table, link, note } from '../kit'

const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null)

export default function Engagement({ cls }) {
  const [open, setOpen] = useState(null)
  const students = active(cls)
  const items = cls.modules.flatMap(liveItems)
  if (!students.length) return <Empty>Add students to this class to see their activity.</Empty>
  if (!items.length) return <Empty>Publish some content to start tracking engagement.</Empty>
  const rows = students.map((s) => ({ s, c: completion(cls, s.id) }))
  const student = students.find((s) => s.id === open)

  return (
    <div className="space-y-4">
      <Stats items={[['Average completion', `${average(rows.map((r) => r.c.percent))}%`], ['Not started', rows.filter((r) => !r.c.opened).length], ['Completed everything', rows.filter((r) => r.c.percent === 100).length], ['Published items', items.length]]} />
      <Table head={['Student', 'Opened', 'Completed', 'Last active', '']}
        rows={rows.map(({ s, c }) => ({ key: s.id, sort: [s.name, c.opened + 100, c.percent + 1000, c.last, ''], cells: [
          <span className="font-medium">{s.name}</span>,
          `${c.opened} of ${c.total}`,
          <span className="flex min-w-32 items-center gap-2"><span className="w-20"><Progress value={c.percent} label={`${s.name} completion`} bar="bg-mint-deep" /></span><span className="tabular-nums">{c.percent}%</span></span>,
          c.last ? niceWhen(c.last) : 'Never',
          <button type="button" className={link} onClick={() => setOpen(s.id)}>View</button>,
        ] }))} />
      <div>
        <h3 className="mb-2 font-display text-lg font-semibold">By content</h3>
        <ul className="divide-y divide-night/8 rounded-3xl border border-night/6 bg-white px-5">
          {items.map((i) => {
            const done = students.filter((s) => record(cls, s.id, i.id)?.done).length
            return <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_6rem_5rem] items-center gap-3 py-3 text-sm"><span className="truncate">{i.title}</span><Progress value={(done / students.length) * 100} label={`${i.title} completion`} /><span className="text-right text-night/55 tabular-nums">{done} of {students.length}</span></li>
          })}
        </ul>
      </div>
      <p className={note}>Activity for students other than the demo sign-in is sample data.</p>

      {student && (
        <Panel key={student.id} title={`${student.name}: activity`} onClose={() => setOpen(null)}>
          <ul className="divide-y divide-night/8">
            {items.map((i) => {
              const r = record(cls, student.id, i.id)
              return (
                <li key={i.id} className="py-3 text-sm">
                  <div className="flex items-start justify-between gap-3"><span className="font-medium">{i.title}</span><Chip tone={r?.done ? 'good' : r?.opened ? 'warn' : 'plain'}>{r?.done ? 'Completed' : r?.opened ? 'Opened' : 'Not opened'}</Chip></div>
                  {r?.at && <p className={note}>Last activity {niceWhen(r.at)}</p>}
                  {r?.response && <p className="mt-1 rounded-2xl bg-night/5 px-3 py-2 whitespace-pre-wrap">{r.response}</p>}
                  {r?.code && <pre className="mt-1 overflow-x-auto rounded-2xl bg-night p-3 text-xs text-ink">{r.code}</pre>}
                </li>
              )
            })}
          </ul>
        </Panel>
      )}
    </div>
  )
}
