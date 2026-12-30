/* Percentages per student for a month or the whole semester, with shortages picked out. */
import { Bell, Download } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../../components/portal/ui'
import { active, nowLocal } from '../../lib/grades'
import { classOption, classTitle } from '../../lib/classes'
import { toast } from '../../services/notify'
import { update, updateClass } from '../../services/teacherApi'
import { Bar, Chip, Empty, Pick, Stats, Table, note } from '../kit'
import { exportRows, isMarked, monthName, tally } from './model'

export default function Reports({ classes }) {
  const [classId, setClassId] = useState(classes[0]?.id ?? '')
  const [month, setMonth] = useState('')
  const [only, setOnly] = useState('')
  const cls = classes.find((c) => c.id === classId) ?? classes[0]
  if (!cls) return <Empty>Create a class first.</Empty>
  const held = cls.sessions.filter((s) => s.status !== 'cancelled' && isMarked(s))
  const months = [...new Set(held.map((s) => s.date.slice(0, 7)))].sort()
  const sessions = held.filter((s) => !month || s.date.startsWith(month))
  const lectures = sessions.filter((s) => s.type === 'Lecture')
  const practicals = sessions.filter((s) => s.type === 'Practical')
  const limit = cls.rules.shortage
  const all = active(cls).map((s) => ({ s, l: tally(lectures, s.id), p: tally(practicals, s.id), o: tally(sessions, s.id), months: months.map((m) => tally(held.filter((x) => x.date.startsWith(m)), s.id).percent) }))
  const short = all.filter((r) => r.o.percent != null && r.o.percent < limit)
  const rows = only ? short : all
  const percents = all.map((r) => r.o.percent).filter((x) => x != null)
  const semester = !month

  const table = () => [
    ['Name', 'Roll number', 'Lectures %', 'Practicals %', 'Attended', 'Conducted', 'Overall %', ...(semester ? months.map((m) => `${monthName(m)} %`) : []), 'Shortage'],
    ...rows.map((r) => [r.s.name, r.s.register, r.l.percent ?? '', r.p.percent ?? '', r.o.attended, r.o.held, r.o.percent ?? '', ...(semester ? r.months.map((x) => x ?? '') : []), r.o.percent != null && r.o.percent < limit ? 'Yes' : 'No']),
  ]
  const name = `${cls.code} attendance, ${month ? monthName(month) : cls.semester || 'semester'}`
  const pct = (t) => (t.percent == null ? '-' : <span className={t.percent < limit ? 'font-semibold text-[#a8330a]' : ''}>{t.percent}% <span className="text-xs font-normal text-night/45">{t.attended}/{t.held}</span></span>)
  const alertShort = () => {
    update((data) => { for (const r of short) (data.threads[r.s.id] ??= []).push({ from: 'me', text: `Your attendance in ${cls.subject} is ${r.o.percent}%. You need ${limit}%.`, at: nowLocal() }) })
    toast(`Alert added to the messages of ${short.length} student${short.length === 1 ? '' : 's'}.`)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {classes.length > 1 && <Pick label="Class" value={cls.id} onChange={(v) => { setClassId(v); setMonth('') }} options={classes.map(classOption)} />}
        <Pick label="Period" value={month} onChange={setMonth} options={[['', `Whole semester${cls.semester ? ` (${cls.semester})` : ''}`], ...months.map((m) => [m, monthName(m)])]} />
        <Pick label="Students" value={only} onChange={setOnly} options={[['', 'All students'], ['short', 'Shortage only']]} />
        <label className="flex items-center gap-2 text-sm">Shortage below
          <input type="number" min={0} max={100} defaultValue={limit} key={cls.id} onChange={(e) => { const v = Number(e.target.value); if (e.target.value && v >= 0 && v <= 100) updateClass(cls.id, (c) => { c.rules.shortage = v }) }} className="h-9 w-20 rounded-xl border border-night/12 px-3" />%
        </label>
      </div>
      <Stats items={[['Sessions conducted', sessions.length], ['Lectures / practicals', `${lectures.length} / ${practicals.length}`], ['Class average', percents.length ? `${Math.round(percents.reduce((a, b) => a + b, 0) / percents.length)}%` : '-'], ['Students short', short.length]]} />
      <Bar>
        <p className={`mr-auto ${note}`}>{classTitle(cls)}. Late counts as attended.</p>
        <Button variant="light" disabled={!short.length} onClick={alertShort}><Bell size={15} aria-hidden /> Send shortage alert</Button>
        <Button variant="light" disabled={!rows.length} onClick={() => exportRows(name, table(), 'xlsx')}><Download size={15} aria-hidden /> Excel</Button>
        <Button variant="light" disabled={!rows.length} onClick={() => exportRows(name, table(), 'csv')}>CSV</Button>
      </Bar>
      <Table head={['Student', 'Lectures', 'Practicals', 'Overall', ...(semester ? ['By month'] : [])]} empty={only ? 'No student is short.' : 'No students yet.'} rows={rows.map((r) => ({
        key: r.s.id,
        sort: [r.s.name, r.l.percent ?? -1, r.p.percent ?? -1, r.o.percent ?? -1, ...(semester ? [undefined] : [])],
        cells: [
          <><span className="block font-medium">{r.s.name}</span><span className="text-xs text-night/50">{r.s.register}</span></>,
          pct(r.l), pct(r.p),
          r.o.percent == null ? '-' : <Chip tone={r.o.percent < limit ? 'bad' : 'good'}>{r.o.percent}%{r.o.percent < limit && ', shortage'}</Chip>,
          ...(semester ? [<span className="flex gap-2">{months.map((m, i) => <span key={m} className="text-center text-xs"><span className="block text-night/45">{new Date(`${m}-01T00:00`).toLocaleDateString('en-IN', { month: 'short' })}</span><span className={`tabular-nums ${r.months[i] != null && r.months[i] < limit ? 'font-semibold text-[#a8330a]' : ''}`}>{r.months[i] ?? '-'}</span></span>)}</span>] : []),
        ],
      }))} />
    </div>
  )
}
