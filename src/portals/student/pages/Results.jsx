/* Results for this semester, straight from each teacher's gradebook: only what has been released. */
import { Download } from 'lucide-react'
import { useState } from 'react'
import { RubricView } from '../../../components/grading/Rubric'
import { uid } from '../../../content/model'
import { csv, download } from '../../teacher/lib/office'
import { niceWhen } from '../../teacher/lib/grades'
import { updateClass } from '../../teacher/services/teacherApi'
import { useMyResults } from '../components/myResults'
import { Button, ring } from '../components/ui'
import { sgpa, student } from '../data'

const card = 'rounded-3xl border border-night/8 bg-white'
const faded = 'text-xs text-ink/60'
const big = 'font-display text-4xl font-bold tracking-tight tabular-nums'
const show = (n) => (n == null ? '-' : Math.round(n * 100) / 100)
const chip = 'inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap'

export default function Results() {
  const rows = useMyResults()
  const got = rows.reduce((n, r) => n + r.got, 0)
  const outOf = rows.reduce((n, r) => n + r.outOf, 0)
  const released = rows.filter((r) => r.overall)
  const open = rows.flatMap((r) => r.items).filter((i) => i.request?.status === 'open').length

  const save = () => download(`results-${student.register}.csv`, csv([['Subject', 'Item', 'Mark', 'Out of', 'Overall %', 'Grade'],
    ...rows.flatMap((r) => r.items.map((i) => [r.c.subject, i.title, i.mark ?? 'Not released', i.max, r.overall?.total ?? 'Not released', r.overall?.grade ?? '']))]))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-night/55">
        <p>{student.programme}, {student.semester}, {student.section}</p>
        <Button variant="light" className="h-9" disabled={!rows.length} onClick={save}><Download size={15} aria-hidden /> Download (CSV)</Button>
      </div>

      <section aria-label="Summary" className="grid divide-white/10 overflow-hidden rounded-3xl bg-night text-ink max-md:divide-y md:grid-cols-3 md:divide-x">
        <div className="px-6 py-3">
          <h2 className={faded}>Released marks</h2>
          <p className={big}>{outOf ? `${Math.round((got / outOf) * 100)}%` : '-'}</p>
          <p className={`mt-1.5 ${faded}`}>{show(got)} of {outOf} marks</p>
        </div>
        <div className="px-6 py-3">
          <h2 className={faded}>Overall grades released</h2>
          <p className={big}>{released.length}<span className="text-lg text-ink/50"> of {rows.length}</span></p>
          <p className={`mt-1.5 ${faded}`}>{open ? `${open} re-evaluation request${open > 1 ? 's' : ''} open` : 'No re-evaluation request open'}</p>
        </div>
        <div className="px-6 py-3">
          <h2 className={faded}>Earlier semesters (sample record)</h2>
          <ol aria-label="Grade point average by semester" className="mt-2 flex gap-5">
            {sgpa.map(([term, value]) => <li key={term}><span className="block font-display text-xl font-bold tabular-nums">{value}</span><span className="text-[11px] text-ink/50">{term}</span></li>)}
          </ol>
        </div>
      </section>

      {!rows.length && <p className={`${card} p-5 text-sm text-night/60`}>You are not enrolled in a published class yet.</p>}
      {rows.map((r) => <Subject key={r.c.id} row={r} />)}
    </div>
  )
}

function Subject({ row }) {
  const { c, items, parts, overall } = row
  return (
    <section aria-label={c.subject} className={`${card} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div><h2 className="font-display text-base font-bold tracking-tight">{c.subject}</h2><p className="text-xs text-night/55">{c.code}</p></div>
        {overall
          ? <p className="flex items-center gap-3"><span className="font-display text-2xl font-bold tabular-nums">{overall.total == null ? '-' : `${overall.total}%`}</span><span className="grid h-9 min-w-10 place-items-center rounded-xl bg-night px-2 font-display text-sm font-bold text-ink">{overall.grade}</span></p>
          : <span className={`${chip} bg-night/6`}>Overall grade not released</span>}
      </div>
      {overall && (
        <dl className="flex flex-wrap gap-2 px-5 pb-4">
          {parts.filter((p) => p.weight > 0).map((p) => <div key={p.key} className="rounded-2xl bg-night/4 px-4 py-2"><dt className="text-xs text-night/55">{p.name}, weight {p.weight}%</dt><dd className="text-sm font-semibold tabular-nums">{p.percent == null ? 'Nothing counted yet' : `${p.percent}%`}</dd></div>)}
        </dl>
      )}
      <ul className="divide-y divide-night/6 border-t border-night/8">
        {items.map((i) => <Item key={i.id} row={row} item={i} />)}
        {!items.length && <li className="px-5 py-4 text-sm text-night/55">Nothing has been set yet.</li>}
      </ul>
    </section>
  )
}

function Item({ row, item }) {
  const { c, sid } = row
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const { work: w, source, request } = item
  const released = item.mark != null
  const state = released ? null : item.submitted(sid) ? 'Awaiting release' : item.closed(sid) ? 'Not handed in' : 'Open'
  const questions = item.kind === 'exam' ? source.questions.filter((q) => w?.feedback?.[q.id] || w?.rubric?.[q.id]) : []
  const ask = () => {
    updateClass(c.id, (x) => { x.reviews.push({ id: uid(), sid, item: item.id, reason: reason.trim(), status: 'open', note: '', at: new Date().toISOString() }) }, 'Re-evaluation requested')
    setReason('')
  }
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`flex w-full flex-wrap items-center gap-3 px-5 py-3 text-left hover:bg-night/3 ${ring}`}>
        <span className="min-w-0 flex-1 basis-52"><span className="block text-sm font-semibold">{item.title}</span><span className="block text-xs text-night/55">{item.kind === 'assignment' ? 'Assignment' : item.type === 'Quiz' ? 'Quiz' : 'Examination'}</span></span>
        {request && <span className={`${chip} ${request.status === 'open' ? 'bg-warning/30' : 'bg-success/25'}`}>{request.status === 'open' ? 'Re-evaluation open' : 'Re-evaluation answered'}</span>}
        {released ? <span className="font-display text-lg font-bold tabular-nums">{item.mark}<span className="text-sm text-night/40">/{item.max}</span></span> : <span className={`${chip} bg-night/6`}>{state}</span>}
      </button>
      {open && (
        <div className="space-y-3 bg-night/3 px-5 py-4 text-sm">
          {!released && <p className="text-night/60">Your mark and feedback appear here once your teacher releases them.</p>}
          {released && (item.late > 0 || item.moderated !== 0) && <p>{item.late > 0 && `Late penalty −${item.late}. `}{item.moderated !== 0 && `Moderation ${item.moderated > 0 ? '+' : ''}${item.moderated}.`}</p>}
          {released && item.kind === 'assignment' && source.rubric.length > 0 && w?.scores && <RubricView rubric={source.rubric} scores={w.scores} />}
          {released && (item.kind === 'assignment' ? w?.feedback : w?.comment) && <p className="whitespace-pre-wrap"><strong>Feedback:</strong> {item.kind === 'assignment' ? w.feedback : w.comment}</p>}
          {released && questions.map((q) => (
            <div key={q.id}><p className="font-medium">{q.text}</p>{q.rubric?.length > 0 && w.rubric?.[q.id] && <RubricView rubric={q.rubric} scores={w.rubric[q.id]} />}{w.feedback?.[q.id] && <p className="text-night/70">{w.feedback[q.id]}</p>}</div>
          ))}
          {request && <p><strong>Your request{request.at && `, ${niceWhen(request.at)}`}:</strong> {request.reason}{request.note && <span className="block"><strong>Teacher’s reply:</strong> {request.note}</span>}</p>}
          {released && request?.status !== 'open' && (
            <div className="flex flex-wrap gap-2">
              <input aria-label={`Reason to re-evaluate ${item.title}`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why should this be checked again?" className={`h-10 min-w-56 flex-1 rounded-full border border-night/12 bg-white px-4 ${ring}`} />
              <Button className="h-10" disabled={!reason.trim()} onClick={ask}>Ask for re-evaluation</Button>
            </div>
          )}
        </div>
      )}
    </li>
  )
}
