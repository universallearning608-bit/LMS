/* Totals for each subject, then every session with the student's status. */
import { useState } from 'react'
import { monthName, statusName, statusTone } from '../../teacher/components/attendance/model'
import { Chip, Pick, Table } from '../../teacher/components/kit'
import { niceDate } from '../../teacher/lib/grades'
import { Button } from './ui'

const PAGE = 20

export default function HistoryList({ subjects }) {
  const [f, setF] = useState({ subject: '', type: '', month: '', status: '' })
  const [limit, setLimit] = useState(PAGE)
  const set = (patch) => { setF((x) => ({ ...x, ...patch })); setLimit(PAGE) }
  const all = subjects.flatMap((s) => s.history).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start))
  const rows = all.filter((r) => (!f.subject || r.classId === f.subject) && (!f.type || r.type === f.type) && (!f.month || r.date.startsWith(f.month)) && (!f.status || r.mark === f.status))
  const pct = (t) => (t.held ? `${t.percent}% (${t.attended}/${t.held})` : '-')

  return (
    <>
      <h2 className="pt-2 font-display text-lg font-semibold tracking-tight">By subject</h2>
      <Table head={['Subject', 'Conducted', 'Attended', 'Lectures', 'Practicals', 'Overall']} rows={subjects.map((s) => ({
        key: s.id,
        sort: [s.name, s.held, s.attended, s.lectures.percent ?? -1, s.practicals.percent ?? -1, s.percent],
        cells: [<span className="font-medium">{s.name}</span>, s.held, s.attended, pct(s.lectures), pct(s.practicals), <Chip tone={s.percent < 75 ? 'bad' : 'good'}>{s.percent}%{s.percent < 75 && ', shortage'}</Chip>],
      }))} />
      <div className="flex flex-wrap items-center gap-2 pt-2">
        <h2 className="mr-auto font-display text-lg font-semibold tracking-tight">Attendance history</h2>
        <Pick label="Subject" value={f.subject} onChange={(v) => set({ subject: v })} options={[['', 'All subjects'], ...subjects.map((s) => [s.id, s.name])]} />
        <Pick label="Session type" value={f.type} onChange={(v) => set({ type: v })} options={[['', 'All session types'], ...[...new Set(all.map((r) => r.type))].map((t) => [t, t])]} />
        <Pick label="Month" value={f.month} onChange={(v) => set({ month: v })} options={[['', 'All months'], ...[...new Set(all.map((r) => r.date.slice(0, 7)))].map((m) => [m, monthName(m)])]} />
        <Pick label="Status" value={f.status} onChange={(v) => set({ status: v })} options={[['', 'All statuses'], ['P', 'Present'], ['A', 'Absences only'], ['L', 'Late']]} />
      </div>
      <Table head={['Date', 'Subject', 'Session', 'Status']} empty="No session matches." rows={rows.slice(0, limit).map((r) => ({
        key: r.key,
        sort: [r.date + r.start, r.subject, r.type, r.mark],
        cells: [
          <><span className="block">{niceDate(r.date)}</span><span className="text-xs text-night/50">{r.start} to {r.end}</span></>,
          r.subject,
          <><span className="block">{r.type}</span><span className="text-xs text-night/50">{r.room}</span></>,
          <><Chip tone={statusTone(r.mark)}>{statusName(r.mark)}</Chip>{r.corrected && <span className="ml-2 text-xs text-night/50">Corrected</span>}</>,
        ],
      }))} />
      {rows.length > limit && <Button variant="light" onClick={() => setLimit(limit + PAGE)}>Show more ({rows.length - limit} left)</Button>}
    </>
  )
}
