/* The exam list: what can be taken now, what is coming, and a score card for each finished paper. */
import { ArrowRight, ClipboardCheck, Hourglass, Play, Timer, X } from 'lucide-react'
import { useState } from 'react'
import { attemptsFor, countOf, endFor, tried, triesOf } from '../../../../assessments/model'
import { examMax, examResult, finalMark, gradeItems, niceWhen, nowLocal } from '../../../teacher/lib/grades'
import { Tabs, ring, tones } from '../ui'

const title = 'font-display text-lg font-bold tracking-tight'
const kind = (e) => (e.kind === 'Quiz' ? 'Quiz' : 'Examination')
const span = (ms) => {
  const mins = Math.max(1, Math.round(ms / 60000))
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'}`
  const hours = Math.round(mins / 60)
  return hours < 48 ? `${hours} hour${hours === 1 ? '' : 's'}` : `${Math.round(hours / 24)} days`
}

/* a score is shown only once the student may see it, by the same rule as the paper itself */
function scoreOf({ c, e, w, sid }) {
  if (!tried(w) || !(e.results || e.instant)) return null
  const r = examResult(e, sid)
  const item = gradeItems(c).find((i) => i.id === e.id)
  const got = r.pending ? r.score : (item ? finalMark(c, item, sid) : null) ?? r.score
  return got == null ? null : { got, max: examMax(e), pending: r.pending }
}

/* one finished paper, laid out like a score card */
function ScoreCard({ row: r, open }) {
  const s = scoreOf(r)
  const missed = r.label === 'Missed'
  const share = s?.max ? Math.min(1, Math.max(0, s.got / s.max)) : 0
  const state = missed ? 'Not attempted' : !s ? 'Result awaited' : s.pending ? 'Marking in progress' : 'Result declared'
  const at = new Date(r.e.start)
  const Icon = missed ? X : Hourglass
  return (
    <button type="button" onClick={() => open(r.e.id)} className={`flex h-full w-full flex-col overflow-hidden rounded-2xl border border-night/10 bg-white text-left shadow-sm shadow-night/5 transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-night/10 motion-reduce:transform-none ${ring}`}>
      <span className="block border-b-2 border-night px-5 pt-4 pb-3">
        <span className="flex items-baseline justify-between gap-3 text-xs text-night/55">
          <span className="truncate">{r.c.subject}</span>
          <span className="shrink-0 tabular-nums">{at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </span>
        <span className="mt-0.5 block truncate font-display text-lg font-bold tracking-tight">{r.e.title}</span>
        <span className="block text-xs text-night/55">{kind(r.e)}</span>
      </span>

      <span className="flex flex-1 items-center gap-5 px-5 py-5">
        <span className="relative grid size-24 shrink-0 place-items-center">
          <svg viewBox="0 0 36 36" aria-hidden className="absolute inset-0 size-full -rotate-90">
            <circle cx="18" cy="18" r="16" fill="none" strokeWidth="2.6" strokeDasharray={s ? undefined : '2 3'} className="stroke-night/10" />
            {s && <circle cx="18" cy="18" r="16" fill="none" strokeWidth="2.6" strokeLinecap="round" pathLength="100" strokeDasharray={`${share * 100} 100`} className={share ? (s.pending ? 'stroke-warning' : 'stroke-mint-deep') : 'stroke-transparent'} />}
          </svg>
          {s ? (
            <span className="text-center leading-none">
              <span className="block font-display text-2xl font-bold tabular-nums">{s.got}</span>
              <span className="text-xs text-night/45 tabular-nums">of {s.max}</span>
            </span>
          ) : <Icon size={22} aria-hidden className="text-night/40" />}
        </span>
        <span className="min-w-0">
          <span className="block font-display text-2xl leading-tight font-bold tabular-nums">{s && !s.pending ? `${Math.round(share * 100)}%` : s ? 'So far' : `${examMax(r.e)} marks`}</span>
          <span className={`mt-1.5 inline-block rounded-md px-2 py-1 text-xs font-semibold ${missed ? 'bg-rotation-2/30' : s?.pending ? 'bg-warning/30' : s ? 'bg-mint/45' : 'bg-night/6'}`}>{state}</span>
        </span>
      </span>

      <span className="flex items-center justify-between border-t border-dashed border-night/15 px-5 py-3 text-sm font-semibold">{r.act}<ArrowRight size={15} aria-hidden /></span>
    </button>
  )
}

export default function Board({ rows, open }) {
  const [subject, setSubject] = useState('all')
  const subjects = [...new Set(rows.map((r) => r.c.subject))]
  const shown = rows.filter((r) => subject === 'all' || r.c.subject === subject)
  const of = (group) => shown.filter((r) => r.group === group).sort((a, b) => (group === 2 ? b.e.start.localeCompare(a.e.start) : a.e.start.localeCompare(b.e.start)))
  const [now, next, done] = [of(0), of(1), of(2)]
  const scored = done.map(scoreOf).filter((s) => s && !s.pending && s.max)
  const average = scored.length ? Math.round((scored.reduce((n, s) => n + s.got / s.max, 0) / scored.length) * 100) : null
  const clock = new Date(nowLocal())

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-night/55">{now.length ? `${now.length} paper${now.length === 1 ? ' is' : 's are'} waiting for you` : next.length ? `Next paper opens in ${span(new Date(next[0].e.start) - clock)}` : 'Nothing to attempt right now'}</p>
        {subjects.length > 1 && <Tabs label="Subject" value={subject} onChange={setSubject} options={[['all', 'All subjects'], ...subjects.map((s) => [s, s])]} />}
      </div>

      <div className="!mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section aria-label="Open to attempt" className="flex min-w-0 flex-col gap-4">
          {now.map((r) => {
            const { c, e, w, sid } = r
            const end = new Date(endFor(e, sid))
            const gone = Math.min(100, Math.max(0, ((clock - new Date(e.start)) / (end - new Date(e.start))) * 100))
            return (
              <article key={c.id + e.id} className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-night/10 bg-white shadow-md shadow-night/5">
                <div className="flex-1 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-night text-mint"><ClipboardCheck size={17} /></span>
                      <p className="min-w-0 leading-tight"><span className="block truncate text-sm font-bold">{c.subject}</span><span className="block text-xs text-night/55">{kind(e)}</span></p>
                    </div>
                    <p className={`rounded-md px-2.5 py-1 text-xs font-semibold ${tones[c.tone]}`}>{r.label}</p>
                  </div>
                  <h2 className="mt-5 font-display text-2xl font-bold tracking-tight sm:text-3xl">{e.title}</h2>
                  <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
                    {[['Duration', `${e.duration} min`], ['Questions', countOf(e)], ['Marks', examMax(e)], ['Attempts left', Math.max(0, attemptsFor(e, sid) - triesOf(w).length)]].map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-xs text-night/50">{k}</dt><dd className="font-display text-xl font-bold tabular-nums">{v}</dd></div>)}
                  </dl>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-dashed border-night/15 bg-night/2 px-5 py-4 sm:px-6">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="flex items-center gap-1.5 text-sm font-semibold"><Hourglass size={13} aria-hidden /> Closes in {span(end - clock)}</span><span className="text-xs text-night/50">{niceWhen(endFor(e, sid))}</span></p>
                    <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-night/10"><span className="block h-full rounded-full bg-rotation-2" style={{ width: `${gone}%` }} /></span>
                  </div>
                  <button type="button" onClick={() => open(e.id)} className={`flex h-11 min-w-36 items-center justify-center gap-2 rounded-lg bg-night px-6 text-sm font-semibold text-ink transition-[translate] duration-200 hover:-translate-y-0.5 motion-reduce:transform-none max-sm:w-full ${ring}`}><Play size={13} fill="currentColor" aria-hidden /> {r.act} <span className="sr-only">{e.title}</span></button>
                </div>
              </article>
            )
          })}
          {!now.length && <p className="grid flex-1 place-content-center rounded-2xl border border-dashed border-night/15 bg-white p-8 text-center text-sm text-night/55">No paper is open to attempt.</p>}
        </section>

        <section aria-label="Summary" className="flex flex-col items-center rounded-2xl border border-night/8 bg-white p-5 shadow-sm shadow-night/5">
          <div role="img" aria-label={average == null ? 'No scores yet' : `Average score ${average} percent`} className="relative grid size-32 place-items-center">
            <svg viewBox="0 0 36 36" aria-hidden className="absolute inset-0 size-full -rotate-90">
              <circle cx="18" cy="18" r="16" fill="none" strokeWidth="2.6" className="stroke-night/8" />
              <circle cx="18" cy="18" r="16" fill="none" strokeWidth="2.6" pathLength="100" strokeDasharray={`${average ?? 0} 100`} className="stroke-night" />
            </svg>
            <p className="text-center leading-none"><span className="block font-display text-3xl font-bold tabular-nums">{average == null ? '-' : `${average}%`}</span><span className="mt-1 block text-[11px] text-night/50">average score</span></p>
          </div>
          <dl className="mt-4 w-full divide-y divide-night/8 border-t border-night/8">
            {[['Open now', now.length, 'bg-rotation-2'], ['Upcoming', next.length, 'bg-rotation-3'], ['Completed', done.length, 'bg-mint']].map(([k, v, color]) => (
              <div key={k} className="flex items-center justify-between py-2.5 last:pb-0"><dt className="flex items-center gap-2 text-sm text-night/60"><span aria-hidden className={`size-2 rounded-full ${color}`} />{k}</dt><dd className="font-display text-lg font-bold tabular-nums">{v}</dd></div>
            ))}
          </dl>
        </section>
      </div>

      {next.length > 0 && (
        <section aria-label="Coming up">
          <h2 className={`mb-3 ${title}`}>Coming up</h2>
          <ul className={`grid gap-3 ${next.length > 1 ? 'md:grid-cols-2' : ''}`}>
            {next.map((r) => {
              const at = new Date(r.e.start)
              return (
                <li key={r.c.id + r.e.id}>
                  <button type="button" onClick={() => open(r.e.id)} className={`flex h-full w-full overflow-hidden rounded-2xl border border-night/8 bg-white text-left transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 motion-reduce:transform-none hover:shadow-lg hover:shadow-night/8 ${ring}`}>
                    <span className={`grid w-20 shrink-0 content-center justify-items-center py-4 leading-none ${tones[r.c.tone]}`}>
                      <span className="text-xs text-night/55">{at.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                      <span className="my-1 font-display text-3xl font-bold tabular-nums">{at.getDate()}</span>
                      <span className="text-xs text-night/55">{at.toLocaleDateString('en-GB', { month: 'short' })}</span>
                    </span>
                    <span className="min-w-0 flex-1 p-4">
                      <span className="block text-xs text-night/55">{r.c.subject}, {kind(r.e).toLowerCase()}</span>
                      <span className="block font-semibold">{r.e.title}</span>
                      <span className="mt-1 flex items-center gap-1.5 text-xs text-night/55"><Timer size={13} aria-hidden /> {r.e.duration} minutes, {examMax(r.e)} marks</span>
                      <span className="block text-xs text-night/55">{niceWhen(r.e.start)} to {niceWhen(r.e.end)}</span>
                      <span className="mt-2 flex items-center justify-between gap-2"><span className="rounded-md bg-night/5 px-2 py-1 text-xs font-semibold">Opens in {span(at - clock)}</span><span className="flex items-center gap-1 text-sm font-medium">{r.act}<ArrowRight size={14} aria-hidden /></span></span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {done.length > 0 && (
        <section aria-label="Results">
          <h2 className={`mb-3 ${title}`}>Results</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {done.map((r) => <li key={r.c.id + r.e.id}><ScoreCard row={r} open={open} /></li>)}
          </ul>
        </section>
      )}
    </div>
  )
}
