/* The diary by day, week, month or semester, across one class or all of them. */
import { ChevronLeft, ChevronRight, Download, Printer } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Tabs, ring } from '../../../../components/portal/ui'
import { byTime, diary, mondayOf, timed, topicStatus } from '../../../../teaching/model'
import { classOption, classTitle, group } from '../../lib/classes'
import { niceDate, today } from '../../lib/grades'
import { download, xlsx } from '../../lib/office'
import { toast } from '../../services/notify'
import { faculty, tenant } from '../../services/tenant'
import { Empty, Pick, Search, Stats, note } from '../kit'
import { shift } from '../sessionForm'
import EntryDetails, { details } from './EntryDetails'
import { when } from './PlanForm'

const monthOf = (date) => new Date(`${date}T12:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
const moveMonth = (date, n) => { const d = new Date(`${date.slice(0, 7)}-01T12:00`); d.setMonth(d.getMonth() + n); return d.toLocaleDateString('en-CA') }
const semesterKey = (c) => `${c.academicYear}|${c.semester}`
const semesterName = (key) => `${key.split('|')[0]}, semester ${key.split('|')[1]}`
const arrow = `grid size-10 place-items-center rounded-full border border-night/10 bg-white ${ring}`

export default function Reports({ cls, classes }) {
  const [period, setPeriod] = useState('month')
  const [date, setDate] = useState(today())
  const [picked, setPicked] = useState(cls.id)
  const [semester, setSemester] = useState(semesterKey(cls))
  const [query, setQuery] = useState('')
  const [secret, setSecret] = useState(false)
  const semesters = [...new Set(classes.map(semesterKey))].sort()

  const monday = mondayOf(date)
  const inPeriod = {
    day: (e) => e.date === date,
    week: (e) => e.date >= monday && e.date <= shift(monday, 6),
    month: (e) => e.date.slice(0, 7) === date.slice(0, 7),
    semester: (e) => semesterKey(e.cls) === semester,
  }[period]
  const label = { day: niceDate(date), week: `${niceDate(monday)} to ${niceDate(shift(monday, 6))}`, month: monthOf(date), semester: semesterName(semester) }[period]
  const step = (n) => setDate(period === 'month' ? moveMonth(date, n) : shift(date, period === 'week' ? 7 * n : n))

  const needle = query.trim().toLowerCase()
  const entries = classes.filter((c) => !picked || c.id === picked)
    .flatMap((c) => diary(c).map((e) => ({ ...timed(c, e), cls: c })))
    .filter(inPeriod)
    /* a search never looks inside remarks that are being left out of the report */
    .filter((e) => !needle || `${niceDate(e.date)} ${e.cls.subject} ${group(e.cls)} ${details(e).filter((d) => secret || !d[2]).map((d) => d[1]).join(' ')}`.toLowerCase().includes(needle))
    .sort(byTime)
  const status = topicStatus(entries.map((e) => ({ topics: e.topics.map((t) => ({ ...t, id: `${e.cls.id}:${t.id}` })) })))
  const count = (s) => [...status.values()].filter((x) => x === s).length
  const scope = picked ? classTitle(classes.find((c) => c.id === picked)) : 'All classes'

  const excel = () => {
    const columns = details(entries[0]).map(([name, , hidden], i) => ({ name, hidden, i })).filter((c) => secret || !c.hidden)
    const rows = [['Date', 'Time', 'Class', 'Subject', 'Session', ...columns.map((c) => c.name), 'Shared with students']]
    for (const e of entries) { const d = details(e); rows.push([niceDate(e.date), `${e.start} to ${e.end}`, group(e.cls), e.cls.subject, e.type, ...columns.map((c) => d[c.i][1] ?? ''), e.published ? 'Yes' : 'No']) }
    download(`Teaching diary ${label}.xlsx`, xlsx(rows))
    toast('Excel report downloaded')
  }

  return (
    <div className="space-y-3">
      <div className="space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tabs label="Period" value={period} onChange={setPeriod} options={[['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly'], ['semester', 'Semester']]} />
          <Pick label="Class" value={picked} onChange={setPicked} options={[['', 'All classes'], ...classes.map(classOption)]} />
        </div>
        {period === 'semester' ? <Pick label="Semester" value={semester} onChange={setSemester} options={semesters.map((s) => [s, semesterName(s)])} /> : (
          <div className="flex items-center justify-between gap-2">
            <button type="button" aria-label="Earlier" onClick={() => step(-1)} className={arrow}><ChevronLeft size={17} aria-hidden /></button>
            <p className="text-center text-sm font-semibold">{label}</p>
            <button type="button" aria-label="Later" onClick={() => step(1)} className={arrow}><ChevronRight size={17} aria-hidden /></button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Search value={query} onChange={setQuery} label="Search this period" />
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-night" checked={secret} onChange={(e) => setSecret(e.target.checked)} />Include private remarks</label>
            <Button variant="light" disabled={!entries.length} onClick={() => window.print()}><Printer size={15} aria-hidden /> Save as PDF</Button>
            <Button variant="light" disabled={!entries.length} onClick={excel}><Download size={15} aria-hidden /> Excel</Button>
          </div>
        </div>
      </div>

      <div className="hidden print:block">
        <h2 className="font-display text-xl font-semibold">Teaching diary: {label}</h2>
        <p className={note}>{tenant.name}. {faculty.name}. {scope}. Printed {niceDate(today())}.</p>
      </div>
      <Stats items={[['Entries', entries.length], ['Topics covered', count('done')], ['Partly or missed', count('partial') + count('missed')], ['Additional topics', new Set(entries.flatMap((e) => e.extra)).size]]} />
      {!entries.length ? <Empty>No diary entries for {label}{needle && ' that match your search'}.</Empty> : entries.map((e) => (
        <Card key={e.cls.id + e.id} className="break-inside-avoid">
          <p className="text-sm font-semibold">{when(e)} to {e.end}, {e.type}</p>
          <p className={note}>{classTitle(e.cls)}</p>
          <EntryDetails entry={e} withPrivate={secret} />
        </Card>
      ))}
    </div>
  )
}
