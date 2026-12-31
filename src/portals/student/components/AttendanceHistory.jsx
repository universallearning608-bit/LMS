/* Every session as a day-by-day register, with filters. */
import { Check, Clock, X } from 'lucide-react'
import { useState } from 'react'
import { monthName, statusName } from '../../teacher/components/attendance/model'
import { Button, ring } from './ui'

const DAYS_SHOWN = 7
const control = `h-10 max-w-full rounded-lg border border-night/10 bg-white px-3 text-sm hover:border-night/25 ${ring}`
const looks = {
  P: { icon: Check, badge: 'bg-mint/45', box: 'border-night/8' },
  OD: { icon: Check, badge: 'bg-mint/45', box: 'border-night/8' },
  L: { icon: Clock, badge: 'bg-warning/45', box: 'border-warning bg-warning/8' },
  A: { icon: X, badge: 'bg-rotation-2/45', box: 'border-rotation-2/60 bg-rotation-2/8' },
}
const part = (date, options) => new Date(`${date}T12:00`).toLocaleDateString('en-GB', options)

export default function HistoryList({ subjects }) {
  const [f, setF] = useState({ subject: '', type: '', month: '', status: '' })
  const [limit, setLimit] = useState(DAYS_SHOWN)
  const set = (patch) => { setF((x) => ({ ...x, ...patch })); setLimit(DAYS_SHOWN) }
  const all = subjects.flatMap((s) => s.history).sort((a, b) => b.date.localeCompare(a.date) || a.start.localeCompare(b.start))
  const scoped = all.filter((r) => (!f.subject || r.classId === f.subject) && (!f.type || r.type === f.type) && (!f.month || r.date.startsWith(f.month)))
  const rows = scoped.filter((r) => !f.status || r.mark === f.status)
  const dates = [...new Set(rows.map((r) => r.date))]
  const picks = [
    ['subject', 'Subject', 'All subjects', subjects.map((s) => [s.id, s.name])],
    ['type', 'Session type', 'All session types', [...new Set(all.map((r) => r.type))].map((t) => [t, t])],
    ['month', 'Month', 'All months', [...new Set(all.map((r) => r.date.slice(0, 7)))].map((m) => [m, monthName(m)])],
  ]

  return (
    <section aria-label="Attendance history" className="overflow-hidden rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5">
      <header className="space-y-3 border-b-2 border-night px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-display text-lg font-bold tracking-tight">Attendance register</h2>
          {picks.map(([key, label, every, options]) => (
            <select key={key} aria-label={label} value={f[key]} onChange={(e) => set({ [key]: e.target.value })} className={control}>
              <option value="">{every}</option>
              {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          ))}
        </div>
        <div role="group" aria-label="Status" className="flex flex-wrap gap-2">
          {[['', 'All sessions'], ['P', 'Present'], ['A', 'Absent'], ['L', 'Late']].map(([code, name]) => (
            <button key={code} type="button" aria-pressed={f.status === code} onClick={() => set({ status: code })} className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors ${f.status === code ? 'border-night bg-night text-ink' : 'border-night/10 text-night/60 hover:border-night/30 hover:text-night'} ${ring}`}>
              {code && <span aria-hidden className={`size-2 rounded-full ${looks[code].badge}`} />}{name}
              <span className="tabular-nums opacity-60">{code ? scoped.filter((r) => r.mark === code).length : scoped.length}</span>
            </button>
          ))}
        </div>
      </header>

      <ol className="divide-y divide-night/8">
        {dates.slice(0, limit).map((date) => {
          const list = rows.filter((r) => r.date === date)
          const day = scoped.filter((r) => r.date === date)
          return (
            <li key={date} className="flex gap-4 px-5 py-4 max-sm:flex-col">
              <div className="flex w-20 shrink-0 flex-col items-center self-start overflow-hidden rounded-lg border border-night/10 text-center max-sm:w-full">
                <p className="w-full bg-night py-1 text-[11px] font-semibold text-ink">{part(date, { month: 'short', year: 'numeric' })}</p>
                <p className="pt-1 font-display text-2xl leading-tight font-bold tabular-nums">{part(date, { day: 'numeric' })}</p>
                <p className="text-[11px] text-night/50">{part(date, { weekday: 'long' })}</p>
                <p className="mt-1 w-full border-t border-night/8 py-1 text-[11px] font-semibold tabular-nums">{day.filter((r) => r.mark !== 'A').length}/{day.length} attended</p>
              </div>
              <ul className="grid min-w-0 flex-1 content-start gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((r) => {
                  const { icon: Icon, badge, box } = looks[r.mark] ?? looks.P
                  return (
                    <li key={r.key} className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 ${box}`}>
                      <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-md ${badge}`}><Icon size={14} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold" title={r.subject}>{r.subject}</span>
                        <span className="block text-xs text-night/50 tabular-nums">{r.start} to {r.end}</span>
                        <span className="block truncate text-xs text-night/50">{r.type}, {r.room}{r.corrected && ', corrected'}</span>
                        <span className="sr-only">{statusName(r.mark)}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </li>
          )
        })}
      </ol>
      {!dates.length && <p className="px-5 py-6 text-sm text-night/55">No session matches.</p>}
      {dates.length > limit && <div className="flex justify-center border-t border-night/8 py-3"><Button variant="light" className="h-9 !rounded-lg" onClick={() => setLimit(limit + DAYS_SHOWN)}>Show earlier days ({dates.length - limit} left)</Button></div>}
    </section>
  )
}
