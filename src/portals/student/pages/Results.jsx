/* Results for this semester, straight from each teacher's gradebook: only what has been released.
   Laid out as a report card: the whole picture, a statement of marks, then the chosen subject's marksheet. */
import { Clock, Download, GraduationCap, MessageSquareText, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { colleges, defaultCollege } from '../../../auth/colleges'
import { RubricView } from '../../../components/grading/Rubric'
import { uid } from '../../../content/model'
import { csv, download } from '../../teacher/lib/office'
import { niceWhen } from '../../teacher/lib/grades'
import { updateClass } from '../../teacher/services/teacherApi'
import { useMyResults } from '../components/myResults'
import { Button, ring } from '../components/ui'
import { sgpa, student } from '../data'

const card = 'rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5'
const show = (n) => (n == null ? '-' : Math.round(n * 100) / 100)
const chip = 'inline-block rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap'
const pct = (got, outOf) => (outOf ? Math.round((got / outOf) * 100) : null)
/* every mark on screen is shown out of 100, whatever the paper was set out of */
const per100 = (got, outOf) => (outOf ? `${pct(got, outOf)}/100` : '-')
/* one colour language for every score on the page */
const bar = (p) => (p >= 75 ? 'bg-mint-deep' : p >= 40 ? 'bg-rotation-1' : 'bg-rotation-2')
const KINDS = [['assignment', 'Assignments'], ['exam', 'Quizzes and examinations']]

/* marks released for one kind of work in a subject */
const sum = (items, kind) => {
  const marked = items.filter((i) => i.kind === kind && i.mark != null)
  return per100(marked.reduce((n, i) => n + i.mark, 0), marked.reduce((n, i) => n + i.max, 0))
}
const column = (kind, rows) => sum(rows.flatMap((r) => r.items), kind)

/* grade point average, semester by semester */
function Trend() {
  const values = sgpa.map(([, v]) => v)
  const low = Math.min(...values) - 0.5
  const range = Math.max(...values) + 0.3 - low
  const x = (i) => 20 + (i * 240) / (sgpa.length - 1)
  const y = (v) => 66 - ((v - low) / range) * 52
  return (
    <svg viewBox="0 0 280 92" className="w-full" role="img" aria-label={`Grade point average by semester: ${sgpa.map(([t, v]) => `${t} ${v}`).join(', ')}`}>
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="var(--color-night)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {sgpa.map(([term, v], i) => (
        <g key={term} textAnchor="middle" fill="currentColor">
          <circle cx={x(i)} cy={y(v)} r="4" fill="var(--color-mint-deep)" stroke="var(--color-night)" strokeWidth="1.5" />
          <text x={x(i)} y={y(v) - 9} fontSize="11" fontWeight="700">{v}</text>
          <text x={x(i)} y="88" fontSize="10" opacity="0.5">{term}</text>
        </g>
      ))}
    </svg>
  )
}

export default function Results() {
  const rows = useMyResults()
  const got = rows.reduce((n, r) => n + r.got, 0)
  const outOf = rows.reduce((n, r) => n + r.outOf, 0)
  const released = rows.filter((r) => r.overall)
  const all = rows.flatMap((r) => r.items.map((i) => ({ ...i, subject: r.c.subject })))
  const open = all.filter((i) => i.request?.status === 'open').length
  const ranked = all.filter((i) => i.mark != null && i.max).sort((a, b) => b.mark / b.max - a.mark / a.max)
  const percent = pct(got, outOf)
  const [picked, setPicked] = useState('')
  const chosen = rows.find((r) => r.c.id === picked) ?? rows[0]
  const college = colleges[defaultCollege].name
  const select = (id) => {
    setPicked(id)
    requestAnimationFrame(() => document.getElementById(`result-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const save = () => download(`results-${student.register}.csv`, csv([['Subject', 'Item', 'Mark', 'Out of', 'Out of 100', 'Overall out of 100', 'Grade'],
    ...rows.flatMap((r) => r.items.map((i) => [r.c.subject, i.title, i.mark ?? 'Not released', i.max, i.mark == null ? 'Not released' : pct(i.mark, i.max), r.overall?.total ?? 'Not released', r.overall?.grade ?? '']))]))

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div><h2 className="font-display text-3xl font-bold tracking-tight">Report card</h2><p className="mt-1 text-sm text-night/55">{student.programme}, {student.semester}, {student.section}</p></div>
        <Button variant="light" className="h-10 !rounded-lg" disabled={!rows.length} onClick={save}><Download size={15} aria-hidden /> Download (CSV)</Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-label="Summary" className={`${card} flex flex-wrap items-center gap-6 p-5 sm:px-6`}>
          <div role="img" aria-label={percent == null ? 'No marks released yet' : `${percent} out of 100 in released marks`} className="relative grid size-36 shrink-0 place-items-center">
            <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90">
              <circle cx="50" cy="50" r="44" fill="none" strokeWidth="7" className="stroke-night/8" />
              <circle cx="50" cy="50" r="44" fill="none" strokeWidth="7" pathLength="100" strokeDasharray={`${percent ?? 0} 100`} className="stroke-night" />
            </svg>
            <p className="text-center"><span className="block font-display text-4xl leading-none font-bold tracking-tight tabular-nums">{percent ?? '-'}</span><span className="mt-1 block text-[11px] text-night/50">out of 100</span></p>
          </div>
          <div className="min-w-0 flex-1 basis-56 divide-y divide-night/8">
            {ranked.length > 1 ? [['Your best score', ranked[0], 'bg-mint-deep'], ['Room to improve', ranked.at(-1), 'bg-rotation-2']].map(([name, i, dot]) => (
              <div key={name} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <p className="min-w-0 flex-1"><span className="flex items-center gap-2 text-xs font-semibold text-night/55"><span aria-hidden className={`size-2 rounded-full ${dot}`} />{name}</span><span className="mt-0.5 block truncate text-sm font-semibold">{i.title}</span><span className="block truncate text-xs text-night/50">{i.subject}</span></p>
                <p className="font-display text-2xl font-bold tabular-nums">{pct(i.mark, i.max)}<span className="text-sm text-night/40">/100</span></p>
              </div>
            )) : <p className="text-sm text-night/55">Your scores appear here as teachers release marks.</p>}
          </div>
        </section>
        <section aria-label="Grade point average" className={`${card} p-5`}>
          <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold text-night/55"><TrendingUp size={14} aria-hidden /> Earlier semesters (sample record)</h3>
          <Trend />
        </section>
      </div>

      {rows.length > 0 && (
        <section aria-label="Statement of marks" className={`${card} overflow-hidden`}>
          <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-2 border-night px-5 py-4 sm:px-6">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-lg bg-night text-mint"><GraduationCap size={20} /></span>
            <div className="min-w-0 flex-1"><p className="font-display text-lg leading-tight font-bold tracking-tight">{college}</p><p className="text-xs text-night/55">Statement of marks, {student.semester}</p></div>
            <p className={`${chip} bg-night/5 text-night/60`}>{released.length} of {rows.length} grades released</p>
          </header>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-b border-night/8 bg-night/2 px-5 py-3 sm:px-6 lg:grid-cols-4">
            {[['Student', student.name], ['Register number', student.register], ['Programme', student.programme], ['Section', student.section]].map(([name, value]) => (
              <div key={name}><dt className="text-[11px] text-night/45">{name}</dt><dd className="text-sm font-semibold">{value}</dd></div>
            ))}
          </dl>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-sm tabular-nums">
              <caption className="sr-only">Marks released in each subject. Choose a subject to open its marksheet.</caption>
              <thead>
                <tr className="border-b border-night/15 text-left text-[11px] font-semibold text-night/50">
                  {['Code', 'Subject', 'Assignments', 'Quizzes and exams', 'Total', 'Grade'].map((h, n) => <th key={h} scope="col" className={`py-2.5 font-semibold ${n === 0 ? 'pl-5 sm:pl-6' : 'px-3'} ${n > 1 ? 'text-right' : ''} ${n === 5 ? 'pr-5 sm:pr-6' : ''}`}>{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-night/8">
                {rows.map((r) => {
                  const p = pct(r.got, r.outOf)
                  const on = r === chosen
                  return (
                    <tr key={r.c.id} onClick={() => select(r.c.id)} className={`cursor-pointer transition-colors ${on ? 'bg-night/4' : 'hover:bg-night/2'}`}>
                      <td className="py-3 pl-5 text-xs text-night/50 sm:pl-6">{r.c.code}</td>
                      <th scope="row" className="px-3 text-left font-semibold"><button type="button" aria-pressed={on} onClick={(e) => { e.stopPropagation(); select(r.c.id) }} className={`text-left underline-offset-4 hover:underline ${ring}`}>{r.c.subject}</button></th>
                      <td className="px-3 text-right text-night/70">{sum(r.items, 'assignment')}</td>
                      <td className="px-3 text-right text-night/70">{sum(r.items, 'exam')}</td>
                      <td className="px-3 text-right"><span className="inline-flex items-center gap-2 font-display font-bold">{p != null && <span aria-hidden className={`size-2 rounded-full ${bar(p)}`} />}{per100(r.got, r.outOf)}</span></td>
                      <td className="px-3 pr-5 text-right sm:pr-6">{r.overall ? <span className="font-display font-bold">{r.overall.grade}</span> : <span className="text-xs text-night/40">Awaited</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-night font-bold">
                  <th scope="row" colSpan={2} className="py-3 pl-5 text-left font-display sm:pl-6">Total</th>
                  <td className="px-3 text-right">{column('assignment', rows)}</td>
                  <td className="px-3 text-right">{column('exam', rows)}</td>
                  <td className="px-3 text-right font-display">{per100(got, outOf)}</td>
                  <td className="pr-5 sm:pr-6" />
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="border-t border-night/8 px-5 py-2.5 text-xs text-night/45 sm:px-6">All marks are out of 100. Only released marks are counted. {all.filter((i) => i.mark == null).length} items still to be marked, {open} re-evaluation {open === 1 ? 'request' : 'requests'} open.</p>
        </section>
      )}

      {!rows.length && <p className={`${card} p-5 text-sm text-night/60`}>You are not enrolled in a published class yet.</p>}
      {chosen && (
        <>
          {rows.length > 1 && (
            <div role="group" aria-label="Subject marksheet" className="flex flex-wrap gap-2 pt-2">
              {rows.map((r) => <button key={r.c.id} type="button" title={r.c.subject} aria-pressed={r === chosen} onClick={() => setPicked(r.c.id)} className={`h-9 rounded-lg border px-4 text-sm font-semibold transition-colors ${r === chosen ? 'border-night bg-night text-ink' : 'border-night/10 bg-white text-night/60 hover:border-night/30 hover:text-night'} ${ring}`}>{r.c.code}</button>)}
            </div>
          )}
          <Subject key={chosen.c.id} row={chosen} />
        </>
      )}
    </div>
  )
}

function Subject({ row }) {
  const { c, items, parts, overall, got, outOf } = row
  const [openId, setOpenId] = useState('')
  const percent = overall?.total ?? pct(got, outOf)
  const waiting = items.filter((i) => i.mark == null).length
  return (
    <section id={`result-${c.id}`} aria-label={c.subject} className={`${card} scroll-mt-24 overflow-hidden`}>
      <header className="flex flex-wrap items-stretch justify-between border-b border-night/8">
        <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-4 sm:px-6">
          <p className="text-xs font-semibold text-night/45">{c.code}, marksheet</p>
          <h2 className="font-display text-xl font-bold tracking-tight">{c.subject}</h2>
        </div>
        <dl className="flex divide-x divide-night/8 border-l border-night/8 max-sm:w-full max-sm:border-t max-sm:border-l-0">
          {[[overall ? 'Final score' : 'Marks', percent == null ? '-' : `${percent}/100`], ['Pending', waiting]].map(([name, value]) => (
            <div key={name} className="flex flex-1 flex-col-reverse items-center justify-center px-5 py-3"><dt className="text-[11px] text-night/45">{name}</dt><dd className="font-display text-2xl font-bold tabular-nums">{value}</dd></div>
          ))}
        </dl>
        <div className="grid w-24 place-content-center bg-night px-3 py-3 text-center text-ink max-sm:w-full">
          <span className="font-display text-2xl leading-none font-bold text-mint">{overall?.grade ?? '-'}</span>
          <span className="mt-1 text-[11px] text-ink/60">{overall ? 'Grade' : 'Grade awaited'}</span>
        </div>
      </header>
      {overall && (
        <dl className="flex flex-wrap gap-2 border-b border-night/8 px-5 py-3 sm:px-6">
          {parts.filter((p) => p.weight > 0).map((p) => <div key={p.key} className="rounded-lg border border-night/8 px-4 py-2"><dt className="text-xs text-night/55">{p.name}, weight {p.weight}%</dt><dd className="text-sm font-semibold tabular-nums">{p.percent == null ? 'Nothing counted yet' : `${p.percent}/100`}</dd></div>)}
        </dl>
      )}
      {KINDS.map(([kind, name]) => {
        const list = items.filter((i) => i.kind === kind)
        if (!list.length) return null
        const marked = list.filter((i) => i.mark != null)
        const chosen = list.find((i) => i.id === openId)
        return (
          <div key={kind} className="border-b border-night/8 px-5 py-4 last:border-b-0 sm:px-6">
            <h3 className="flex flex-wrap items-baseline justify-between gap-2 text-xs font-semibold text-night/55"><span className="font-display text-sm font-bold text-night">{name}</span><span className="tabular-nums">{marked.length} of {list.length} marked{marked.length > 0 && `, ${per100(marked.reduce((n, i) => n + i.mark, 0), marked.reduce((n, i) => n + i.max, 0))}`}</span></h3>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {list.map((i) => <Tile key={i.id} sid={row.sid} item={i} open={i.id === openId} onToggle={() => setOpenId(i.id === openId ? '' : i.id)} />)}
            </ul>
            {chosen && <Detail key={chosen.id} row={row} item={chosen} />}
          </div>
        )
      })}
      {!items.length && <p className="px-5 py-4 text-sm text-night/55">Nothing has been set yet.</p>}
    </section>
  )
}

/* One piece of work as a score card. */
function Tile({ sid, item, open, onToggle }) {
  const { work: w, request } = item
  const released = item.mark != null
  const state = released ? null : item.submitted(sid) ? 'Awaiting release' : item.closed(sid) ? 'Not handed in' : 'Open'
  const p = released ? pct(item.mark, item.max) : null
  const feedback = released && (item.kind === 'assignment' ? w?.feedback : w?.comment)
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={onToggle} className={`flex h-full w-full flex-col rounded-xl border p-4 text-left transition-[border-color,box-shadow] duration-200 hover:shadow-md hover:shadow-night/5 ${open ? 'border-night ring-1 ring-night' : released ? 'border-night/12 hover:border-night/30' : 'border-night/8 bg-night/2 hover:border-night/25'} ${ring}`}>
        <span className="text-[11px] font-semibold text-night/45">{item.kind === 'assignment' ? 'Assignment' : item.type === 'Quiz' ? 'Quiz' : 'Examination'}</span>
        <span className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 font-semibold">{item.title}</span>
        {released ? (
          <span className="mt-3 flex items-end justify-between gap-2">
            <span className="font-display text-3xl leading-none font-bold tabular-nums">{p ?? '-'}<span className="text-sm text-night/40">/100</span></span>
            <span className="flex items-center gap-1.5 text-xs font-semibold tabular-nums"><span aria-hidden className={`size-2 rounded-full ${bar(p)}`} />{item.mark} of {item.max}</span>
          </span>
        ) : <span className="mt-3 flex h-7.5 items-center"><span className={`${chip} ${state === 'Not handed in' ? 'bg-rotation-2/30' : 'bg-night/6 text-night/60'}`}>{state === 'Awaiting release' && <Clock size={11} aria-hidden className="mr-1 inline" />}{state}</span></span>}
        <span aria-hidden className="mt-3 block h-1 overflow-hidden rounded-full bg-night/8"><span className={`block h-full rounded-full ${bar(p)}`} style={{ width: `${p ?? 0}%` }} /></span>
        {(feedback || request) && <span className="mt-2 flex items-center gap-1 text-[11px] text-night/50"><MessageSquareText size={11} aria-hidden />{request ? (request.status === 'open' ? 'Re-evaluation open' : 'Re-evaluation answered') : 'Feedback'}</span>}
      </button>
    </li>
  )
}

function Detail({ row, item }) {
  const { c, sid } = row
  const [reason, setReason] = useState('')
  const { work: w, source, request } = item
  const released = item.mark != null
  const questions = item.kind === 'exam' ? source.questions.filter((q) => w?.feedback?.[q.id] || w?.rubric?.[q.id]) : []
  const ask = () => {
    updateClass(c.id, (x) => { x.reviews.push({ id: uid(), sid, item: item.id, reason: reason.trim(), status: 'open', note: '', at: new Date().toISOString() }) }, 'Re-evaluation requested')
    setReason('')
  }
  return (
    <div className="mt-3 space-y-3 rounded-xl bg-night/3 px-4 py-4 text-sm">
      <p className="font-semibold">{item.title}</p>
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
          <input aria-label={`Reason to re-evaluate ${item.title}`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why should this be checked again?" className={`h-10 min-w-56 flex-1 rounded-lg border border-night/12 bg-white px-4 ${ring}`} />
          <Button className="h-10 !rounded-lg" disabled={!reason.trim()} onClick={ask}>Ask for re-evaluation</Button>
        </div>
      )}
    </div>
  )
}
