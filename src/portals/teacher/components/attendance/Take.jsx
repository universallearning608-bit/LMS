/* Date, then session, then the class list. Nothing is saved until the review is confirmed. */
import { Check, Clock, History, MapPin, Upload } from 'lucide-react'
import { useState } from 'react'
import Modal from '../../../../assignments/Modal'
import { Button, Card, ring } from '../../../../components/portal/ui'
import { active, niceDate, niceWhen, today } from '../../lib/grades'
import { parseCsv } from '../../lib/office'
import { toast } from '../../services/notify'
import { updateClass } from '../../services/teacherApi'
import { Chip, Empty, Pick, Search, Table, field, link, note } from '../kit'
import { sessionName } from '../sessionForm'
import { STATUS, byTime, isMarked, statusName, statusTone, submit, tally } from './model'

const pressed = { P: 'aria-pressed:border-mint-deep aria-pressed:bg-success/40', A: 'aria-pressed:border-rotation-2 aria-pressed:bg-danger/40', L: 'aria-pressed:border-rotation-1 aria-pressed:bg-warning/50' }

export default function Take({ cls }) {
  const students = active(cls)
  const [asked] = useState(() => cls.sessions.find((s) => s.id === new URLSearchParams(window.location.search).get('session')))
  const [date, setDate] = useState(asked?.date ?? today())
  const [picked, setPicked] = useState(asked?.id ?? '')
  const [drafts, setDrafts] = useState({}) // unsubmitted marks, kept per session while you look around
  const [correcting, setCorrecting] = useState(false)
  const [review, setReview] = useState(false)
  const [show, setShow] = useState('')
  const [search, setSearch] = useState('')

  const onDate = cls.sessions.filter((s) => s.date === date && s.status !== 'cancelled').sort(byTime)
  const session = onDate.find((s) => s.id === picked) ?? (onDate.length === 1 ? onDate[0] : null)
  const future = date > today()
  const marked = cls.sessions.filter((s) => s.status !== 'cancelled' && isMarked(s)).sort((a, b) => byTime(b, a))
  const done = session && isMarked(session)
  const editing = session && !future && (!done || correcting)
  const draft = drafts[session?.id] ?? {}
  const marks = { ...session?.marks, ...draft }
  const count = (code) => students.filter((s) => marks[s.id] === code).length
  const unmarked = students.filter((s) => !marks[s.id]).length
  const changes = students.filter((s) => draft[s.id] && draft[s.id] !== session?.marks[s.id])
  const shown = students.filter((s) => (!show || (show === 'none' ? !marks[s.id] : marks[s.id] === show)) && `${s.name} ${s.register}`.toLowerCase().includes(search.toLowerCase()))

  const choose = (nextDate, id = '') => { setDate(nextDate); setPicked(id); setCorrecting(false); setShow(''); setSearch('') }
  const open = (s, edit) => { choose(s.date, s.id); setCorrecting(edit) }
  const setMarks = (patch) => setDrafts((d) => ({ ...d, [session.id]: { ...d[session.id], ...patch } }))
  const discard = () => { setDrafts((d) => ({ ...d, [session.id]: {} })); setCorrecting(false) }
  const save = () => {
    const values = Object.fromEntries(students.filter((s) => marks[s.id]).map((s) => [s.id, marks[s.id]]))
    let ok = false
    updateClass(cls.id, (c) => { ok = submit(c, session.id, values, correcting) }, `${correcting ? 'Corrected' : 'Submitted'} attendance for ${sessionName(session)}, ${niceDate(session.date)}`)
    if (!ok) toast('Attendance for this session was already submitted. Use Correct attendance.', 'bad')
    setReview(false)
    discard()
  }
  /* online and hybrid only: a participant report marks who joined */
  const fromReport = async (file) => {
    if (!file) return
    const cells = new Set(parseCsv(await file.text()).flat().map((v) => v.trim().toLowerCase()))
    const here = students.filter((s) => (s.email && cells.has(s.email.toLowerCase())) || cells.has(s.name.toLowerCase()))
    if (!here.length) return toast('No student email or name from this class was found in that file.', 'bad')
    setMarks(Object.fromEntries(students.map((s) => [s.id, here.includes(s) ? 'P' : 'A'])))
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 lg:grid-cols-2">
      <Card className="space-y-3">
        <label className="flex flex-wrap items-center gap-3 text-sm font-medium">Attendance date
          <input type="date" value={date} onChange={(e) => e.target.value && choose(e.target.value)} className={`${field} !mt-0 !w-48`} />
        </label>
        {onDate.length > 0 ? (
          <>
            <p className="text-sm font-medium">{session ? 'Session' : 'Choose the session'}</p>
            <ul className="grid gap-2">
              {onDate.map((s) => (
                <li key={s.id}>
                  <button type="button" aria-pressed={session?.id === s.id} onClick={() => choose(date, s.id)} className={`h-full w-full rounded-2xl border border-night/12 p-3 text-left hover:border-night/40 aria-pressed:border-night aria-pressed:ring-1 aria-pressed:ring-night ${ring}`}>
                    <span className="flex items-start justify-between gap-2"><span className="text-sm font-semibold">{cls.subject}</span><Chip tone={isMarked(s) ? 'good' : date > today() ? 'plain' : 'warn'}>{isMarked(s) ? 'Marked' : date > today() ? 'Upcoming' : 'Not marked'}</Chip></span>
                    <span className="block text-xs text-night/60">{s.type}{s.title && `: ${s.title}`}</span>
                    <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-night/60"><span className="flex items-center gap-1"><Clock size={12} aria-hidden /> {s.start} to {s.end}</span><span className="flex items-center gap-1"><MapPin size={12} aria-hidden /> {s.room || s.delivery}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : <p className={note}>No session of this class is on your timetable for {niceDate(date)}.</p>}
      </Card>

      <Card className="flex flex-col">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><History size={16} aria-hidden /> Previous attendance <span className="font-normal text-night/55">({marked.length})</span></h3>
        {marked.length ? (
          <ul className="mt-3 max-h-64 divide-y divide-night/8 overflow-y-auto">
            {marked.map((s) => {
              const total = (code) => Object.values(s.marks).filter((m) => m === code).length
              return (
                <li key={s.id} className={`flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-sm ${session?.id === s.id ? 'bg-night/5' : ''}`}>
                  <span className="min-w-0">
                    <span className="block font-semibold">{niceDate(s.date)}</span>
                    <span className="block text-xs text-night/55">{s.start} to {s.end}, {s.type.toLowerCase()}{s.history?.length ? ', corrected' : ''}</span>
                    <span className="block text-xs text-night/70 tabular-nums">{total('P')} present, {total('A')} absent, {total('L')} late</span>
                  </span>
                  <span className="flex shrink-0 gap-3">
                    <button type="button" className={link} aria-label={`View attendance for ${niceDate(s.date)} ${s.start}`} onClick={() => open(s, false)}>View</button>
                    <button type="button" className={link} aria-label={`Edit attendance for ${niceDate(s.date)} ${s.start}`} onClick={() => open(s, true)}>Edit</button>
                  </span>
                </li>
              )
            })}
          </ul>
        ) : <p className={`mt-3 ${note}`}>No attendance has been marked for this class yet.</p>}
      </Card>
      </div>

      {session && future && <Empty>{sessionName(session)} is on {niceDate(session.date)}. Attendance opens on the day.</Empty>}

      {session && !future && (!students.length ? <Empty>No students are enrolled in this class yet.</Empty> : (
        <>
          {done && (
            <Card className="!border-mint-deep !py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm font-medium"><Check size={18} aria-hidden className="text-mint-deep" /> Attendance already marked{session.taken && `, submitted ${niceWhen(session.taken.at)} by ${session.taken.by}`}</p>
                {!correcting && <Button variant="light" onClick={() => setCorrecting(true)}>Correct attendance</Button>}
              </div>
              {session.history?.length > 0 && (
                <details className="mt-2 text-sm"><summary className="cursor-pointer font-medium">Modification history ({session.history.length})</summary>
                  <ul className="mt-2 space-y-2">{[...session.history].reverse().map((h) => (
                    <li key={h.at} className="rounded-2xl bg-night/5 px-3 py-2"><span className="block text-xs text-night/55">{niceWhen(h.at)} by {h.by}</span>{h.changes.map((x) => <span key={x.sid} className="block">{cls.students.find((s) => s.id === x.sid)?.name ?? 'Removed student'}: {statusName(x.from)} to {statusName(x.to)}</span>)}</li>
                  ))}</ul>
                </details>
              )}
            </Card>
          )}

          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-live="polite">
            {[['Present', count('P')], ['Absent', count('A')], ['Late', count('L')], ['Not marked', unmarked]].map(([k, v]) => (
              <div key={k} className="rounded-2xl border border-night/8 bg-white px-4 py-2.5"><dt className="text-xs text-night/55">{k}</dt><dd className="font-display text-2xl font-semibold tabular-nums">{v}</dd></div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-2">
            <Search value={search} onChange={setSearch} label="Search name or roll number" />
            <Pick label="Show" value={show} onChange={setShow} options={[['', 'All students'], ['P', 'Present'], ['A', 'Absent'], ['L', 'Late'], ['none', 'Not marked']]} />
            {editing && <Button variant="light" onClick={() => setMarks(Object.fromEntries(students.map((s) => [s.id, 'P'])))}><Check size={15} aria-hidden /> Mark all present</Button>}
            {editing && session.delivery !== 'In-person' && (
              <label className={`cursor-pointer ${link}`}><Upload size={14} className="mr-1 inline" aria-hidden />Import online class report
                <input type="file" accept=".csv,.txt" className="sr-only" onChange={(e) => { fromReport(e.target.files[0]); e.target.value = '' }} />
              </label>
            )}
          </div>

          <Table head={['Student', 'Roll number', editing ? 'Mark' : 'Status', 'Attendance so far']} empty="No student matches." rows={shown.map((s) => {
            const p = tally(cls.sessions, s.id).percent
            return {
              key: s.id,
              sort: [s.name, s.register, undefined, p ?? -1],
              cells: [
                <span className="font-medium">{s.name}</span>,
                <span className="tabular-nums text-night/60">{s.register}</span>,
                editing ? (
                  <span role="group" aria-label={`Attendance for ${s.name}`} className="flex gap-1">
                    {STATUS.map(([code, label]) => <button key={code} type="button" aria-pressed={marks[s.id] === code} onClick={() => setMarks({ [s.id]: code })} className={`h-9 rounded-full border border-night/12 px-3 text-xs font-semibold ${pressed[code]} ${ring}`}>{label}</button>)}
                  </span>
                ) : <Chip tone={statusTone(marks[s.id])}>{statusName(marks[s.id])}</Chip>,
                p == null ? '-' : <Chip tone={p < cls.rules.shortage ? 'bad' : 'plain'}>{p}%{p < cls.rules.shortage && ', short'}</Chip>,
              ],
            }
          })} />

          {editing && (
            <div className="sticky bottom-3 flex flex-wrap items-center justify-end gap-2 rounded-full border border-night/10 bg-white/95 py-2 pr-2 pl-5 shadow-sm">
              <p className="mr-auto text-sm text-night/65">{unmarked ? `${unmarked} still to mark` : correcting ? `${changes.length} change${changes.length === 1 ? '' : 's'}` : 'Everyone is marked'}</p>
              {(correcting || Object.keys(draft).length > 0) && <Button variant="light" onClick={discard}>{correcting ? 'Cancel' : 'Clear'}</Button>}
              <Button disabled={unmarked > 0 || (correcting && !changes.length)} onClick={() => setReview(true)}>Review and submit</Button>
            </div>
          )}
        </>
      ))}

      {review && (
        <Modal title={correcting ? 'Confirm the correction' : 'Review attendance'} onClose={() => setReview(false)}>
          <p className={note}>{cls.subject}, {session.type.toLowerCase()}, {niceDate(session.date)} {session.start} to {session.end}</p>
          <p className="my-3 text-sm font-semibold">{count('P')} present, {count('A')} absent, {count('L')} late</p>
          {correcting ? <ul className="space-y-1 text-sm">{changes.map((s) => <li key={s.id}>{s.name}: {statusName(session.marks[s.id])} to <strong>{statusName(draft[s.id])}</strong></li>)}</ul>
            : ['A', 'L'].map((code) => count(code) > 0 && <div key={code} className="mb-2 text-sm"><p className="font-medium">{statusName(code)}</p><ul>{students.filter((s) => marks[s.id] === code).map((s) => <li key={s.id} className="text-night/70">{s.name}, {s.register}</li>)}</ul></div>)}
          <div className="mt-4 flex justify-end gap-2"><Button variant="light" onClick={() => setReview(false)}>Go back</Button><Button onClick={save}>{correcting ? 'Save correction' : 'Submit attendance'}</Button></div>
        </Modal>
      )}
    </div>
  )
}
