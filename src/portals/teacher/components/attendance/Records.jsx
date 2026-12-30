/* Every saved record, narrowed by class, subject, student, date, type and status. */
import { Download } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../../components/portal/ui'
import { niceDate } from '../../lib/grades'
import { classOption } from '../../lib/classes'
import { Bar, Chip, Pick, Table, field, link, note } from '../kit'
import { STATUS, exportRows, monthName, records, statusName, statusTone } from './model'

const PAGE = 100

export default function Records({ classes }) {
  const [f, setF] = useState({ classId: '', subject: '', student: '', type: '', month: '', date: '', status: '' })
  const [limit, setLimit] = useState(PAGE)
  const set = (patch) => { setF((x) => ({ ...x, ...patch })); setLimit(PAGE) }
  const inClass = classes.filter((c) => (!f.classId || c.id === f.classId) && (!f.subject || c.subject === f.subject))
  const all = records(inClass)
  const students = [...new Map(inClass.flatMap((c) => c.students).map((s) => [s.register, s.name]))].sort((a, b) => a[1].localeCompare(b[1]))
  const rows = all.filter((r) => (!f.student || r.student.register === f.student) && (!f.type || r.s.type === f.type) && (!f.month || r.s.date.startsWith(f.month)) && (!f.date || r.s.date === f.date) && (!f.status || r.mark === f.status))
  const months = [...new Set(all.map((r) => r.s.date.slice(0, 7)))]
  const types = [...new Set(all.map((r) => r.s.type))]
  const table = () => [['Date', 'Time', 'Class', 'Subject', 'Session', 'Student', 'Roll number', 'Status'], ...rows.map((r) => [r.s.date, `${r.s.start}-${r.s.end}`, r.c.name || r.c.section, r.c.subject, r.s.type, r.student.name, r.student.register, statusName(r.mark)])]
  const attended = rows.filter((r) => r.mark !== 'A').length

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {classes.length > 1 && <Pick label="Class" value={f.classId} onChange={(v) => set({ classId: v, student: '' })} options={[['', 'All classes'], ...classes.map(classOption)]} />}
        {classes.length > 1 && <Pick label="Subject" value={f.subject} onChange={(v) => set({ subject: v, student: '' })} options={[['', 'All subjects'], ...[...new Set(classes.map((c) => c.subject))].map((s) => [s, s])]} />}
        <Pick label="Student" value={f.student} onChange={(v) => set({ student: v })} options={[['', 'All students'], ...students]} />
        <Pick label="Session type" value={f.type} onChange={(v) => set({ type: v })} options={[['', 'All session types'], ...types.map((t) => [t, t])]} />
        <Pick label="Month" value={f.month} onChange={(v) => set({ month: v, date: '' })} options={[['', 'All months'], ...months.map((m) => [m, monthName(m)])]} />
        <input type="date" aria-label="Date" value={f.date} onChange={(e) => set({ date: e.target.value, month: '' })} className={`${field} !mt-0 !w-44`} />
        <Pick label="Status" value={f.status} onChange={(v) => set({ status: v })} options={[['', 'Present, absent and late'], ...STATUS]} />
        {Object.values(f).some(Boolean) && <button type="button" className={link} onClick={() => set({ classId: '', subject: '', student: '', type: '', month: '', date: '', status: '' })}>Clear filters</button>}
      </div>
      <Bar>
        <p className={`mr-auto ${note}`}>{rows.length} records{rows.length > 0 && `, ${Math.round((attended / rows.length) * 100)}% attended`}</p>
        <Button variant="light" disabled={!rows.length} onClick={() => exportRows('Attendance records', table(), 'xlsx')}><Download size={15} aria-hidden /> Excel</Button>
        <Button variant="light" disabled={!rows.length} onClick={() => exportRows('Attendance records', table(), 'csv')}>CSV</Button>
      </Bar>
      <Table head={['Date', 'Session', 'Student', 'Status']} empty="No record matches." rows={rows.slice(0, limit).map((r) => ({
        key: `${r.s.id}-${r.student.id}-${r.c.id}`,
        sort: [r.s.date + r.s.start, r.s.type, r.student.name, r.mark],
        cells: [
          <><span className="block">{niceDate(r.s.date)}</span><span className="text-xs text-night/50">{r.s.start} to {r.s.end}</span></>,
          <><span className="block">{r.c.subject}</span><span className="text-xs text-night/50">{r.s.type}{r.s.history?.length ? ', corrected' : ''}</span></>,
          <><span className="block font-medium">{r.student.name}</span><span className="text-xs text-night/50">{r.student.register}</span></>,
          <Chip tone={statusTone(r.mark)}>{statusName(r.mark)}</Chip>,
        ],
      }))} />
      {rows.length > limit && <Button variant="light" className="mt-3" onClick={() => setLimit(limit + PAGE)}>Show more ({rows.length - limit} left)</Button>}
    </>
  )
}
