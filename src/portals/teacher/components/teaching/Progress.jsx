/* How much of the curriculum is done, and what is running late. Worked out from the diary and lesson plans. */
import { useState } from 'react'
import { Card, Heading, Progress as Meter, Tabs } from '../../../../components/portal/ui'
import { progress, weeklySeries } from '../../../../teaching/model'
import { niceDate } from '../../lib/grades'
import { Chip, Empty, Stats, Table, link, note } from '../kit'
import { PlanLines } from '../lazyCharts'

const chip = { done: ['good', 'Completed'], partial: ['warn', 'Partly done'], pending: ['plain', 'Pending'] }
const short = (d) => new Date(`${d}T12:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export default function Progress({ cls, open }) {
  const [show, setShow] = useState('all')
  const p = progress(cls)
  if (!p.total) return <Empty>Progress is tracked against the published curriculum. <a className={link} href={`/teacher/class?id=${cls.id}&tab=curriculum`}>Open the curriculum</a></Empty>
  const units = [...new Set(p.rows.map((r) => r.unitId))].map((id) => {
    const rows = p.rows.filter((r) => r.unitId === id)
    return { id, title: rows[0].unit, total: rows.length, due: rows.filter((r) => r.behind || (r.plannedOn && r.state === 'done')).length, done: rows.filter((r) => r.state === 'done').length, late: rows.filter((r) => r.behind).length }
  })
  const series = weeklySeries(cls).map((w) => ({ ...w, name: short(w.week) }))
  const rows = p.rows.filter((r) => show === 'all' || (show === 'behind' ? r.behind : r.state === show))
  const share = (n) => `${(n / p.total) * 100}%`

  return (
    <div className="space-y-3">
      <Stats items={[['Curriculum topics', p.total], ['Completed', p.done], ['Partly done', p.partial], ['Pending', p.pending], ['Additional topics', p.extra.length]]} />
      <Card>
        <div className="flex items-baseline justify-between gap-3"><Heading>Syllabus completion</Heading><p className="font-display text-3xl font-semibold tabular-nums">{p.percent}%</p></div>
        <div role="progressbar" aria-label="Syllabus completion" aria-valuenow={p.percent} aria-valuemin={0} aria-valuemax={100} className="flex h-3 overflow-hidden rounded-full bg-night/10">
          <div className="bg-mint-deep" style={{ width: share(p.done) }} /><div className="bg-warning" style={{ width: share(p.partial) }} />
        </div>
        <p className={`mt-2 ${note}`}>{p.done} of {p.total} topics completed. Partly done topics (amber) do not count until finished.</p>
        {p.extra.length > 0 && <p className="mt-2 text-sm"><span className="text-night/55">Beyond the curriculum:</span> {p.extra.join(', ')}</p>}
      </Card>

      <Card className={p.behind.length ? '!border-danger !bg-danger/10' : ''}>
        <Heading>Falling behind schedule</Heading>
        {p.behind.length ? (
          <ul className="divide-y divide-night/8 text-sm">
            {p.behind.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><span className="font-medium">{r.title}</span><span className="block text-night/55">{r.unit}. Planned {niceDate(r.plannedOn)}</span></span><Chip tone={r.why === 'Missed' ? 'bad' : 'warn'}>{r.why}</Chip></li>)}
          </ul>
        ) : <p className={note}>Nothing is late. A topic is late when its planned date has passed and it is not completed.</p>}
        {p.behind.length > 0 && <button type="button" className={`mt-2 ${link}`} onClick={() => open('planner')}>Plan catch-up lessons</button>}
      </Card>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card>
          <Heading>Planned vs actual</Heading>
          {series.length ? <PlanLines data={series} /> : <p className={note}>Plan a lesson to see the schedule here.</p>}
          <p className={`mt-1 ${note}`}>Topics by the end of each week, running total.</p>
        </Card>
        <Card>
          <Heading>By unit</Heading>
          <ul className="space-y-4">
            {units.map((u) => (
              <li key={u.id} className="text-sm">
                <p className="flex justify-between gap-3"><span className="min-w-0 truncate font-medium">{u.title}</span>{u.late > 0 && <Chip tone="bad">{u.late} late</Chip>}</p>
                {[['Planned by now', u.due, 'bg-night/45'], ['Completed', u.done, 'bg-mint-deep']].map(([label, n, bar]) => (
                  <div key={label} className="mt-1 flex items-center gap-3">
                    <span className="w-28 shrink-0 text-xs text-night/55">{label}</span>
                    <div className="flex-1"><Meter value={Math.round((n / u.total) * 100)} label={`${u.title}, ${label.toLowerCase()}`} bar={bar} /></div>
                    <span className="w-10 text-right text-xs tabular-nums">{n}/{u.total}</span>
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Tabs label="Topics shown" value={show} onChange={setShow} options={[['all', 'All topics'], ['done', 'Completed'], ['partial', 'Partly done'], ['pending', 'Pending'], ['behind', 'Behind']]} />
      <Table head={['Topic', 'Unit', 'Planned', 'Completed', 'Status']} empty="No topics in this group." rows={rows.map((r) => ({
        key: r.id,
        sort: [r.title, r.unit, r.plannedOn, r.doneOn, r.state],
        cells: [r.title, r.unit, r.plannedOn ? niceDate(r.plannedOn) : '-', r.doneOn ? niceDate(r.doneOn) : '-', <span className="flex flex-wrap gap-1"><Chip tone={chip[r.state][0]}>{chip[r.state][1]}</Chip>{r.behind && <Chip tone="bad">Behind</Chip>}</span>],
      }))} />
    </div>
  )
}
