/* The attempt screen. Students use it for real; teachers use it to preview, where nothing is saved. */
import { ArrowLeft, ArrowRight, Check, Clock, Flag, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button, Card, ring } from '../components/portal/ui'
import { TYPE_NAMES, applyPatch, matchChoices } from './model'

const input = `w-full rounded-2xl border border-night/12 bg-white px-4 py-3 text-sm text-night ${ring}`
export const clock = (s) => `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
export const answered = (v) => (Array.isArray(v) ? v.some((x) => x !== '' && x != null) : v != null && String(v).trim() !== '')

export function QuestionBody({ q }) {
  return (
    <>
      <p className="font-semibold whitespace-pre-wrap">{q.text}</p>
      {q.details && <p className="mt-1.5 text-sm whitespace-pre-wrap text-night/65">{q.details}</p>}
      {q.image && <img src={q.image} alt="Picture for this question" className="mt-3 max-h-72 rounded-2xl border border-night/8" />}
    </>
  )
}

export function Answer({ q, n, order, value, onChange }) {
  if (q.type === 'multi') return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-xs text-night/55">Select every correct option</legend>
      {(order ?? q.options.map((_, i) => i)).map((i) => (
        <label key={i} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-night/12 bg-white px-4 py-3 text-sm has-checked:border-night has-focus-visible:outline-2">
          <input type="checkbox" className="size-4 shrink-0 accent-night" checked={(value ?? []).includes(i)} onChange={(e) => onChange(e.target.checked ? [...(value ?? []), i] : value.filter((x) => x !== i))} />
          {q.options[i]}
        </label>
      ))}
    </fieldset>
  )
  if (q.type === 'matching') return (
    <div className="space-y-2">
      {q.pairs.map((pair, i) => (
        <label key={i} className="flex flex-wrap items-center gap-3 text-sm"><span className="min-w-0 flex-1 basis-40">{pair.left}</span>
          <select aria-label={`Match for ${pair.left}`} value={value?.[i] ?? ''} onChange={(e) => onChange(q.pairs.map((_, k) => (k === i ? e.target.value : value?.[k] ?? '')))} className={`${input} sm:!w-64`}>
            <option value="">Choose a match</option>{matchChoices(q).map((c, k) => <option key={k}>{c}</option>)}
          </select>
        </label>
      ))}
    </div>
  )
  if (q.type === 'numerical') return <input type="number" step="any" aria-label={`Answer ${n}`} placeholder="Type a number" value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={input} />
  if (q.type === 'code') return (
    <div className="space-y-1">
      <p className="text-xs text-night/55">{q.language}. Your code is marked by your teacher; it is not run here.</p>
      <textarea aria-label={`Answer ${n}`} rows={12} spellCheck={false} value={value ?? q.starter ?? ''} onChange={(e) => onChange(e.target.value)} className={`${input} font-mono`} />
    </div>
  )
  if (q.type === 'mcq' || q.type === 'tf') return (
    <fieldset className="space-y-2">
      <legend className="sr-only">Answer to question {n}</legend>
      {(order ?? q.options.map((_, i) => i)).map((i, at) => (
        <label key={i} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-night/12 bg-white px-4 py-3 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink has-focus-visible:outline-2">
          <input type="radio" name={q.id} className="sr-only" checked={value === i} onChange={() => onChange(i)} />
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full border border-current/25 text-xs font-semibold">{q.type === 'tf' ? (value === i ? <Check size={14} /> : '') : 'ABCD'[at] ?? at + 1}</span>
          {q.options[i]}
        </label>
      ))}
    </fieldset>
  )
  if (q.type === 'blank') return <input aria-label={`Answer ${n}`} placeholder="Type the missing word or words" value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={input} />
  return <textarea aria-label={`Answer ${n}`} rows={q.type === 'short' ? 4 : 10} placeholder="Write your answer" value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={input} />
}

/* Which tab this is, so a save from elsewhere can be told apart from our own. */
const TAB = Math.random().toString(36).slice(2, 10)
const NONE = { answers: {}, review: {} }

/* run = {ends, answers, review, at, order, options, rev}.
   A real attempt reads `stored`, the saved copy, and saves only its own changes through onSave(patch, events).
   A preview keeps everything here and saves nothing. */
export default function Player({ exam, initial, stored, preview = false, onSave, onSubmit, onExit }) {
  const [own, setOwn] = useState(initial)
  const [waiting, setWaiting] = useState(NONE)
  const [now, setNow] = useState(Date.now)
  const [asking, setAsking] = useState(false)
  const [elsewhere, setElsewhere] = useState(false)
  const pending = useRef(NONE)
  const events = useRef([])
  const timer = useRef(null)
  const sent = useRef(false)
  const startRev = useRef(initial.rev ?? 0)
  const root = useRef(null)
  const api = useRef({})
  api.current = { onSave, preview }

  const run = useMemo(() => {
    if (preview) return own
    const next = structuredClone(stored ?? initial)
    applyPatch(next, waiting, TAB, exam.noBack)
    return next
  }, [preview, own, stored, initial, waiting, exam.noBack])
  const left = Math.max(0, Math.ceil((run.ends - now) / 1000))
  const list = run.order.map((id) => exam.questions.find((q) => q.id === id)).filter(Boolean)
  const at = Math.min(run.at, list.length - 1)
  const q = list[at]
  const done = list.filter((x) => answered(run.answers[x.id])).length
  const flagged = list.filter((x) => run.review[x.id]).length
  const saved = !Object.keys(waiting.answers).length && !Object.keys(waiting.review).length && waiting.at == null

  /* a newer save from another tab: it is already in `stored`, so only tell the student */
  useEffect(() => { if (!preview && stored?.by && stored.by !== TAB && stored.rev > startRev.current) setElsewhere(true) }, [preview, stored?.rev, stored?.by])

  const flush = () => {
    clearTimeout(timer.current)
    const patch = pending.current
    const log = events.current
    const changed = Object.keys(patch.answers).length || Object.keys(patch.review).length || patch.at != null
    if (api.current.preview || (!changed && !log.length)) return
    pending.current = NONE
    events.current = []
    api.current.onSave?.(changed ? patch : null, log, TAB)
    setWaiting(NONE)
  }
  const later = () => { clearTimeout(timer.current); timer.current = setTimeout(flush, 400) }
  const note = (type, detail = '') => {
    if (api.current.preview) return
    events.current = [...events.current, { type, detail, at: new Date().toISOString() }]
  }
  /* autosave shortly after every change */
  const change = ({ answers = {}, review = {}, at: to }) => {
    if (preview) {
      setOwn((r) => { const next = structuredClone(r); applyPatch(next, { answers, review, at: to }, TAB, exam.noBack); return next })
      return
    }
    const p = pending.current
    pending.current = { answers: { ...p.answers, ...answers }, review: { ...p.review, ...review }, ...(to ?? p.at) != null && { at: to ?? p.at } }
    setWaiting(pending.current)
    for (const id of Object.keys(answers)) note('saved', `Question ${run.order.indexOf(id) + 1}`)
    if (to != null) note('moved', `Question ${to + 1}`)
    later()
  }
  const submit = () => {
    if (sent.current) return
    sent.current = true
    flush()
    onSubmit(run)
  }
  const leave = () => { note('left', 'Saved and left'); flush(); onExit() }

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500)
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const hidden = () => { note(document.hidden ? 'hidden' : 'visible'); flush() }
    const closing = () => { note('left', 'Page closed or reloaded'); flush() }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', closing)
    return () => {
      clearInterval(t)
      document.body.style.overflow = before
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', closing)
      flush()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (left === 0) submit() }, [left]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { root.current.scrollTo(0, 0) }, [at, asking])
  const warning = left <= 60 ? 'Less than one minute left. Your answers are submitted at zero.' : left <= 300 && exam.duration > 5 ? 'Less than five minutes left.' : ''

  return createPortal(
    <div ref={root} role="dialog" aria-modal="true" aria-label={exam.title} className="fixed inset-0 z-50 overflow-y-auto bg-ink text-night">
      <header className="sticky top-0 z-10 border-b border-night/8 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="mr-auto min-w-0">
            <h2 className="truncate font-display text-base font-semibold tracking-tight">{exam.title}</h2>
            <p role="status" className="text-xs text-night/55">{preview ? 'Preview. Nothing is saved.' : saved ? 'All answers saved' : 'Saving…'}{!preview && exam.noBack && '. You cannot return to earlier questions.'}</p>
          </div>
          <p role="timer" aria-label="Time left" className={`flex items-center gap-2 rounded-full px-4 py-2 font-semibold tabular-nums ${left <= 60 ? 'bg-danger/30' : left <= 300 ? 'bg-warning/30' : 'bg-night/6'}`}><Clock size={16} aria-hidden />{clock(left)}</p>
          {preview ? <Button variant="light" onClick={onExit}><X size={15} aria-hidden /> Close preview</Button> : <Button variant="light" onClick={leave}>Save and leave</Button>}
        </div>
        {warning && <p role="alert" className={`px-4 py-2 text-center text-sm font-medium ${left <= 60 ? 'bg-danger/30' : 'bg-warning/30'}`}>{warning}</p>}
        {elsewhere && (
          <p role="status" className="flex flex-wrap items-center justify-center gap-3 bg-sky/40 px-4 py-2 text-center text-sm">
            This attempt was changed in another tab. You now see the newest answers.
            <button type="button" className={`font-medium underline underline-offset-4 ${ring}`} onClick={() => setElsewhere(false)}>OK</button>
          </p>
        )}
      </header>

      {asking ? (
        <div className="mx-auto max-w-xl px-4 py-8">
          <Card className="space-y-4 text-center">
            <h3 className="font-display text-xl font-semibold">{preview ? 'This is what students confirm' : 'Submit your answers?'}</h3>
            <dl className="grid grid-cols-3 gap-2">{[['Answered', done], ['Not answered', list.length - done], ['For review', flagged]].map(([k, v]) => <div key={k} className="rounded-2xl bg-night/5 p-3"><dd className="font-display text-2xl font-semibold tabular-nums">{v}</dd><dt className="text-xs text-night/55">{k}</dt></div>)}</dl>
            <p className="text-sm text-night/60">You cannot change this attempt after submitting. It is also submitted automatically when the time runs out.</p>
            <div className="flex justify-center gap-2"><Button variant="light" onClick={() => setAsking(false)}>Keep working</Button><Button onClick={preview ? onExit : submit}>{preview ? 'Close preview' : 'Submit'}</Button></div>
          </Card>
        </div>
      ) : (
        <div className="mx-auto grid max-w-5xl items-start gap-3 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <Card className="space-y-4">
            <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-night/55"><span>Question {at + 1} of {list.length}, {TYPE_NAMES[q.type].toLowerCase()}</span><span>{q.marks} marks</span></p>
            <div><QuestionBody q={q} /></div>
            <Answer key={q.id} q={q} n={at + 1} order={run.options[q.id]} value={run.answers[q.id]} onChange={(v) => change({ answers: { [q.id]: v } })} />
            <div className="flex flex-wrap items-center gap-3 border-t border-night/8 pt-4">
              <button type="button" aria-pressed={Boolean(run.review[q.id])} onClick={() => change({ review: { [q.id]: !run.review[q.id] } })} className={`inline-flex h-10 items-center gap-2 rounded-full border border-night/12 px-4 text-sm aria-pressed:border-transparent aria-pressed:bg-warning/40 ${ring}`}><Flag size={15} aria-hidden /> {run.review[q.id] ? 'Marked for review' : 'Mark for review'}</button>
              {answered(run.answers[q.id]) && <button type="button" className={`text-sm text-night/60 underline underline-offset-4 ${ring}`} onClick={() => change({ answers: { [q.id]: null } })}>Clear answer</button>}
              <span className="ml-auto flex gap-2">
                {!exam.noBack && <Button variant="light" disabled={at === 0} onClick={() => change({ at: at - 1 })}><ArrowLeft size={15} aria-hidden /> Previous</Button>}
                {at < list.length - 1 ? <Button onClick={() => change({ at: at + 1 })}>Next <ArrowRight size={15} aria-hidden /></Button> : <Button onClick={() => setAsking(true)}>Review and submit</Button>}
              </span>
            </div>
          </Card>
          <Card className="space-y-3 lg:sticky lg:top-24">
            <p className="text-sm font-semibold">{done} of {list.length} answered</p>
            <nav aria-label="Questions" className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2">
              {list.map((x, i) => (
                <button key={x.id} type="button" aria-current={i === at ? 'step' : undefined} aria-label={`Question ${i + 1}${answered(run.answers[x.id]) ? ', answered' : ''}${run.review[x.id] ? ', marked for review' : ''}`} disabled={exam.noBack && i !== at} onClick={() => change({ at: i })}
                  className={`disabled:cursor-default relative h-10 rounded-xl border text-sm font-semibold tabular-nums aria-[current]:ring-2 aria-[current]:ring-night ${answered(run.answers[x.id]) ? 'border-night bg-night text-ink' : 'border-night/15 bg-white'} ${ring}`}>
                  {i + 1}{run.review[x.id] && <span aria-hidden className="absolute -top-1 -right-1 size-3 rounded-full border-2 border-white bg-warning" />}
                </button>
              ))}
            </nav>
            <p className="text-xs text-night/50">Filled: answered. Dot: marked for review.</p>
            {(!exam.noBack || at === list.length - 1) && <Button className="w-full" onClick={() => setAsking(true)}>Submit</Button>}
          </Card>
        </div>
      )}
    </div>,
    document.body,
  )
}
