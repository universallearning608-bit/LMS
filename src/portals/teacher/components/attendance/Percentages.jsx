/* Each enrolled student's attendance in one class, lowest first. */
import { active } from '../../lib/grades'
import { Chip, Empty, Table, note } from '../kit'
import { tally } from './model'

export default function Percentages({ cls }) {
  const rows = active(cls).map((s) => ({ s, ...tally(cls.sessions, s.id) })).sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101) || a.s.name.localeCompare(b.s.name))
  if (!rows.length) return <Empty>No students are enrolled in this class yet.</Empty>
  const counted = rows.filter((r) => r.percent != null)
  const average = counted.length ? `${Math.round(counted.reduce((sum, r) => sum + r.percent, 0) / counted.length)}%` : '-'
  const short = counted.filter((r) => r.percent < cls.rules.shortage).length

  return (
    <div className="space-y-3">
      <dl className="grid gap-2 sm:grid-cols-3">
        {[['Students enrolled', rows.length], ['Class average', average], [`Below ${cls.rules.shortage}%`, short]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-night/8 bg-white px-4 py-2.5"><dt className="text-xs text-night/55">{k}</dt><dd className="font-display text-2xl font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>
      <p className={note}>Late counts as attended.</p>
      <Table head={['Student', 'Roll number', 'Classes attended', 'Percentage']} empty="No students." rows={rows.map(({ s, attended, held, percent }) => ({
        key: s.id,
        sort: [s.name, s.register, attended, percent ?? -1],
        cells: [
          <span className="font-medium">{s.name}</span>,
          <span className="tabular-nums text-night/60">{s.register}</span>,
          <span className="tabular-nums">{attended} of {held}</span>,
          percent == null ? '-' : <Chip tone={percent < cls.rules.shortage ? 'bad' : 'good'}>{percent}%{percent < cls.rules.shortage && ', short'}</Chip>,
        ],
      }))} />
    </div>
  )
}
