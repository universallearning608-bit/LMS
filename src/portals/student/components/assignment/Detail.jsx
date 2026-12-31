/* One assignment on its own page: where it stands, the result once marked, the task, and the work handed in.
   The key rules (marks, deadline, late work, files) stay at the side. */
import { ArrowLeft, Check, CheckCircle2, ExternalLink, Users } from 'lucide-react'
import { useState } from 'react'
import { FileList } from '../../../../assignments/Files'
import { MODES, formatNames, groupNumber, groupOf, isLate, isReleased, lateRule, penaltyMarks, penaltyPercent } from '../../../../assignments/model'
import { RubricView } from '../../../../components/grading/Rubric'
import { draw, prose } from '../../../../content/rich'
import { Chip } from '../../../teacher/components/kit'
import { moderationFor, niceWhen, nowLocal } from '../../../teacher/lib/grades'
import { finalOf } from '../myAssignments'
import { Button, ring, tones } from '../ui'
import Form from './Form'

const panel = 'rounded-3xl border border-night/8 bg-white p-5 sm:p-6'
const title = 'font-display text-lg font-semibold tracking-tight'
const span = (ms) => {
  const hours = Math.max(1, Math.round(Math.abs(ms) / 3600000))
  return hours < 48 ? `${hours} hour${hours === 1 ? '' : 's'}` : `${Math.round(hours / 24)} days`
}

export default function Detail({ row, back }) {
  const { c, a, sid, w, draft, reason, due, status } = row
  const [editing, setEditing] = useState(false)
  const [receipt, setReceipt] = useState(false)
  const released = isReleased(w)
  const marked = released && !w.returned
  const members = a.group ? groupOf(c, a, sid).map((id) => c.students.find((s) => s.id === id)?.name) : []
  const writing = !reason && (!w || w.returned || editing || draft)
  const off = w && released ? penaltyMarks(a, w, sid) : 0
  const moderated = moderationFor(c, a.id, sid)
  const missed = !w && Boolean(reason)
  const gap = new Date(due) - new Date(nowLocal())
  const score = marked ? finalOf(row) : null

  /* the road every assignment travels; `at` is the last step reached */
  const at = !w || w.returned ? 0 : released ? 3 : status === 'Under Evaluation' ? 2 : 1
  const steps = [
    ['Set', `${a.max} marks`],
    ['Handed in', w && !w.returned ? niceWhen(w.at) : missed ? 'Missed' : w?.returned ? 'Sent back to you' : 'Waiting for you'],
    ['Being marked', at === 2 ? 'With your teacher' : at > 2 ? 'Done' : ''],
    ['Marked', marked ? `${score} of ${a.max}` : ''],
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <button type="button" onClick={back} className={`inline-flex items-center gap-1.5 text-sm font-medium text-night/70 underline underline-offset-4 ${ring}`}><ArrowLeft size={15} aria-hidden /> All assignments</button>

      <header className="overflow-hidden rounded-3xl border border-night/8 bg-white">
        <div className={`px-5 py-5 sm:px-7 ${tones[c.tone]}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex flex-wrap gap-2 text-xs font-semibold">{[c.subject, a.kind, a.group ? 'Group work' : 'Individual'].map((x) => <span key={x} className="rounded-full bg-white/80 px-3 py-1">{x}</span>)}</p>
            <Chip tone={missed ? 'bad' : { Pending: 'warn', Late: 'bad', 'Under Evaluation': 'plain' }[status] ?? 'good'}>{missed ? 'Closed' : status}</Chip>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">{a.title}</h1>
          {a.brief && <p className="mt-1 max-w-2xl text-sm whitespace-pre-wrap text-night/70">{a.brief}</p>}
        </div>
        <ol aria-label="Progress of this assignment" className="grid grid-cols-4 px-2 py-4 sm:px-5">
          {steps.map(([name, note], i) => {
            const reached = i <= at
            return (
              <li key={name} aria-current={i === at ? 'step' : undefined} className="relative flex flex-col items-center px-1 text-center">
                {i > 0 && <span aria-hidden className={`absolute top-3.5 right-1/2 h-0.5 w-full ${reached ? 'bg-night' : 'bg-night/10'}`} />}
                <span aria-hidden className={`relative grid size-7 place-items-center rounded-full text-xs font-bold ${reached ? 'bg-night text-mint' : missed && i === 1 ? 'bg-rotation-2 text-night' : 'border-2 border-night/15 bg-white text-night/40'}`}>{reached ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                <span className={`mt-2 text-xs font-semibold ${reached ? '' : 'text-night/45'}`}>{name}</span>
                <span className="text-[11px] leading-tight text-night/50">{note}</span>
              </li>
            )
          })}
        </ol>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <aside aria-label="Key details" className="space-y-3 lg:sticky lg:top-24 lg:order-2">
          {marked ? (
            <section aria-label="Score" className="rounded-3xl bg-night p-6 text-center text-ink">
              <div className="mx-auto grid size-32 place-items-center rounded-full" style={{ background: `conic-gradient(var(--color-mint) ${(score / a.max) * 360}deg, rgb(255 255 255 / 0.12) 0)` }}>
                <p className="grid size-26 place-content-center rounded-full bg-night"><span className="font-display text-4xl font-bold tabular-nums">{score}</span><span className="text-xs text-ink/55">out of {a.max}</span></p>
              </div>
              <p className="mt-3 text-sm font-semibold">{Math.round((score / a.max) * 100)}% scored</p>
              {(off > 0 || moderated !== 0) && <p className="mt-1 text-xs text-ink/60">Marked {w.marks}{off > 0 && `, late penalty −${off} (${penaltyPercent(a, w, sid)}%)`}{moderated !== 0 && `, moderation ${moderated > 0 ? '+' : ''}${moderated}`}.</p>}
            </section>
          ) : (
            <section aria-label="Deadline" className={`rounded-3xl p-5 ${!w && !reason && gap < 0 ? 'bg-rotation-2/25' : 'bg-night text-ink'}`}>
              <p className="text-xs font-semibold opacity-60">{w && !w.returned ? 'Deadline' : reason ? 'Closed' : gap < 0 ? 'Overdue by' : 'Time left'}</p>
              <p className="mt-1 font-display text-3xl font-bold tracking-tight">{(w && !w.returned) || reason ? niceWhen(due) : span(gap)}</p>
              {!((w && !w.returned) || reason) && <p className="text-xs opacity-70">Due {niceWhen(due)}</p>}
              {writing && <Button variant={gap < 0 ? 'dark' : 'light'} className="mt-4 w-full" onClick={() => document.getElementById('hand-in')?.scrollIntoView({ behavior: 'smooth' })}>{w ? 'Submit again' : 'Hand in your work'}</Button>}
            </section>
          )}
          {due !== a.due && <p className="rounded-2xl bg-sky/30 px-4 py-2.5 text-sm">Your deadline is extended to <strong>{niceWhen(due)}</strong>.</p>}
          <dl className={`${panel} !py-2 divide-y divide-night/8`}>
            {[['Total marks', a.max], ['Deadline', niceWhen(a.due)], ['Late work', lateRule(a)], ...(a.allowLate && a.cutoff ? [['Final cut-off', niceWhen(a.cutoff)]] : []), ['Attempts', a.attempts],
              ['Hand in', MODES.find(([id]) => id === a.mode)[1]], ['Done', a.group ? `In groups of ${a.groupSize}` : 'Individually'],
              ...(a.mode === 'text' ? [] : [['Formats', formatNames(a)], ['Largest file', `${a.maxMB} MB`]])].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5 text-sm"><dt className="shrink-0 text-night/50">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
        </aside>

        <div className="min-w-0 space-y-4">
          {members.length > 0 && <p className="flex items-start gap-2 rounded-2xl bg-mint/25 px-4 py-3 text-sm"><Users size={17} aria-hidden className="mt-0.5 shrink-0" /> <span>Group {groupNumber(c, a, sid)}: {members.join(', ')}. One member submits for everyone.</span></p>}

          {w?.returned && (
            <section aria-label="Returned for correction" className="space-y-2 rounded-3xl border-2 border-rotation-2 bg-white p-5 sm:p-6">
              <h2 className={title}>Returned for correction</h2>
              <p className="text-sm whitespace-pre-wrap">{w.returned.note}</p>
              {w.feedback && <p className="text-sm whitespace-pre-wrap text-night/70">{w.feedback}</p>}
            </section>
          )}

          {marked && (
            <section aria-label="Result" className={panel}>
              <h2 className={title}>Teacher’s feedback</h2>
              <blockquote className="mt-3 border-l-4 border-mint pl-4 text-base whitespace-pre-wrap">{w.feedback || 'No written feedback.'}</blockquote>
              {w.scores && a.rubric.length > 0 && <div className="mt-4"><RubricView rubric={a.rubric} scores={w.scores} /></div>}
            </section>
          )}

          {(a.objectives || a.instructions || a.topics || a.refs.length > 0 || a.links.length > 0 || (a.rubric.length > 0 && !(marked && w.scores))) && (
            <section aria-label="The task" className={`${panel} space-y-5`}>
              <h2 className={title}>The task</h2>
              {a.instructions && <div><h3 className="mb-1 text-xs font-semibold text-night/50">Instructions</h3><div className={prose} dangerouslySetInnerHTML={{ __html: draw(a.instructions) }} /></div>}
              {a.objectives && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold text-night/50">Objectives</h3>
                  <ul className="space-y-2">{a.objectives.split('\n').filter((l) => l.trim()).map((l, i) => <li key={i} className="flex gap-3 text-sm"><span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-mint/40"><Check size={12} strokeWidth={3} /></span>{l}</li>)}</ul>
                </div>
              )}
              {a.topics && <div><h3 className="mb-2 text-xs font-semibold text-night/50">Topics covered</h3><p className="flex flex-wrap gap-2">{a.topics.split(',').map((t) => <span key={t} className="rounded-full border border-night/12 px-3 py-1 text-xs font-medium">{t.trim()}</span>)}</p></div>}
              {a.rubric.length > 0 && !(marked && w.scores) && <div><h3 className="mb-1 text-xs font-semibold text-night/50">Grading criteria</h3><RubricView rubric={a.rubric} /></div>}
              {(a.refs.length > 0 || a.links.length > 0) && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-night/50">Reference materials</h3>
                  <FileList files={a.refs} />
                  {a.links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noreferrer" className={`flex items-center gap-2 text-sm font-medium underline underline-offset-4 ${ring}`}><ExternalLink size={15} aria-hidden /> {l.title || l.url}</a>)}
                </div>
              )}
            </section>
          )}

          {w && (
            <section aria-label="Your submission" className={`${panel} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className={title}>Your submission</h2>
                <p className="text-xs text-night/50">Attempt {w.attempt ?? 1} of {a.attempts}{w.ref && `, reference ${w.ref}`}</p>
              </div>
              <p className="flex items-start gap-3 rounded-2xl bg-mint/20 px-4 py-3 text-sm">
                <CheckCircle2 size={20} aria-hidden className="shrink-0 text-mint-deep" />
                <span><span className="block font-semibold">{receipt ? 'Submission received' : 'Submitted'} {niceWhen(w.at)}{isLate(a, w, sid) && ' (late)'}</span>
                  {w.by && w.by !== sid && <span className="block text-night/60">Submitted by {c.students.find((s) => s.id === w.by)?.name}</span>}
                  {reason && !marked && <span className="block text-night/60">{reason}</span>}</span>
              </p>
              <FileList files={w.files ?? []} notes={released || w.returned ? w.annotations : {}} />
              {(released || w.returned) && Object.values(w.annotations ?? {}).some((n) => n.length) && <p className="text-xs text-night/55">Preview a file to see your teacher’s notes on it.</p>}
              {w.text && <p className="rounded-2xl bg-night/5 px-4 py-3 text-sm whitespace-pre-wrap">{w.text}</p>}
              {w.history?.length > 0 && (
                <details className="text-sm"><summary className="cursor-pointer font-medium">Earlier attempts ({w.history.length})</summary>
                  <ul className="mt-2 space-y-2">{w.history.map((h, i) => <li key={i} className="rounded-2xl border border-night/10 p-3"><p className="text-night/55">Attempt {i + 1}, {niceWhen(h.at)}{h.returned && `, returned: ${h.returned}`}</p><FileList files={h.files ?? []} /></li>)}</ul>
                </details>
              )}
              {marked && reason && <p className="text-xs text-night/55">{reason}</p>}
              {!writing && !reason && <Button variant="light" onClick={() => setEditing(true)}>Revise and resubmit</Button>}
            </section>
          )}

          {writing && <div id="hand-in" className="scroll-mt-24"><Form row={row} onDone={() => { setEditing(false); setReceipt(true) }} /></div>}
          {missed && <p className="rounded-3xl border border-dashed border-night/20 bg-white px-5 py-6 text-center text-sm text-night/65">{reason}</p>}
        </div>
      </div>
    </div>
  )
}
