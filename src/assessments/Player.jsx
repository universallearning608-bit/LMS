/* The attempt screen. Students use it for real; teachers use it to preview, where nothing is saved. */
import { ArrowLeft, ArrowRight, Check, Clock, Flag, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button, Card, ring } from '../components/portal/ui'
import { TYPE_NAMES } from './model'

const input = `w-full rounded-2xl border border-night/12 bg-white px-4 py-3 text-sm text-night ${ring}`
export const clock = (s) => `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
export const answered = (v) => v != null && String(v).trim() !== ''

export function QuestionBody({ q }) {
  return (
    <>
      <p className="font-semibold whitespace-pre-wrap">{q.text}</p>
      {q.details && <p className="mt-1.5 text-sm whitespace-pre-wrap text-night/65">{q.details}</p>}
      {q.image && <img src={q.image} alt="Picture for this question" className="mt-3 max-h-72 rounded-2xl border border-night/8" />}
    </>
  )
}

function Answer({ q, n, order, value, onChange }) {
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

/* run = {ends, answers, review, at, order, options}; onSave is called as the student works */
export default function Player({ exam, initial, preview = false, onSave, onSubmit, onExit }) {
  const [run, setRun] = useState(initial)
  const [now, setNow] = useState(Date.now)
  const [asking, setAsking] = useState(false)
  const [saved, setSaved] = useState(true)
  const latest = useRef(run)
  const pending = useRef(null)
  const sent = useRef(false)
  const root = useRef(null)
  const left = Math.max(0, Math.ceil((run.ends - now) / 1000))
  const list = run.order.map((id) => exam.questions.find((q) => q.id === id)).filter(Boolean)
  const at = Math.min(run.at, list.length - 1)
  const q = list[at]
  const done = list.filter((x) => answered(run.answers[x.id])).length
  const flagged = list.filter((x) => run.review[x.id]).length

  const flush = () => {
    clearTimeout(pending.current)
    if (!pending.current) return
    pending.current = null
    onSave?.(latest.current)
    setSaved(true)
  }
  /* autosave shortly after every change */
  const change = (patch) => {
    const next = { ...latest.current, ...patch }
    latest.current = next
    setRun(next)
    if (preview) return
    setSaved(false)
    clearTimeout(pending.current)
    pending.current = setTimeout(flush, 400)
  }
  const submit = () => {
    if (sent.current) return
    sent.current = true
    clearTimeout(pending.current)
    pending.current = null
    onSubmit(latest.current)
  }

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500)
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('pagehide', flush)
    return () => { clearInterval(t); document.body.style.overflow = before; window.removeEventListener('pagehide', flush); flush() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (left === 0) submit() }, [left]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { root.current.scrollTo(0, 0) }, [at, asking])

  return createPortal(
    <div ref={root} role="dialog" aria-modal="true" aria-label={exam.title} className="fixed inset-0 z-50 overflow-y-auto bg-ink text-night">
      <header className="sticky top-0 z-10 border-b border-night/8 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="mr-auto min-w-0">
            <h2 className="truncate font-display text-base font-semibold tracking-tight">{exam.title}</h2>
            <p role="status" className="text-xs text-night/55">{preview ? 'Preview. Nothing is saved.' : saved ? 'All answers saved' : 'Saving…'}</p>
          </div>
          <p role="timer" aria-label="Time left" className={`flex items-center gap-2 rounded-full px-4 py-2 font-semibold tabular-nums ${left <= 60 ? 'bg-danger/30' : left <= 300 ? 'bg-warning/30' : 'bg-night/6'}`}><Clock size={16} aria-hidden />{clock(left)}</p>
          {preview ? <Button variant="light" onClick={onExit}><X size={15} aria-hidden /> Close preview</Button> : <Button variant="light" onClick={() => { flush(); onExit() }}>Save and leave</Button>}
        </div>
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
            <Answer key={q.id} q={q} n={at + 1} order={run.options[q.id]} value={run.answers[q.id]} onChange={(v) => change({ answers: { ...latest.current.answers, [q.id]: v } })} />
            <div className="flex flex-wrap items-center gap-3 border-t border-night/8 pt-4">
              <button type="button" aria-pressed={Boolean(run.review[q.id])} onClick={() => change({ review: { ...run.review, [q.id]: !run.review[q.id] } })} className={`inline-flex h-10 items-center gap-2 rounded-full border border-night/12 px-4 text-sm aria-pressed:border-transparent aria-pressed:bg-warning/40 ${ring}`}><Flag size={15} aria-hidden /> {run.review[q.id] ? 'Marked for review' : 'Mark for review'}</button>
              {answered(run.answers[q.id]) && <button type="button" className={`text-sm text-night/60 underline underline-offset-4 ${ring}`} onClick={() => { const rest = { ...latest.current.answers }; delete rest[q.id]; change({ answers: rest }) }}>Clear answer</button>}
              <span className="ml-auto flex gap-2">
                <Button variant="light" disabled={at === 0} onClick={() => change({ at: at - 1 })}><ArrowLeft size={15} aria-hidden /> Previous</Button>
                {at < list.length - 1 ? <Button onClick={() => change({ at: at + 1 })}>Next <ArrowRight size={15} aria-hidden /></Button> : <Button onClick={() => setAsking(true)}>Review and submit</Button>}
              </span>
            </div>
          </Card>
          <Card className="space-y-3 lg:sticky lg:top-24">
            <p className="text-sm font-semibold">{done} of {list.length} answered</p>
            <nav aria-label="Questions" className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2">
              {list.map((x, i) => (
                <button key={x.id} type="button" aria-current={i === at ? 'step' : undefined} aria-label={`Question ${i + 1}${answered(run.answers[x.id]) ? ', answered' : ''}${run.review[x.id] ? ', marked for review' : ''}`} onClick={() => change({ at: i })}
                  className={`relative h-10 rounded-xl border text-sm font-semibold tabular-nums aria-[current]:ring-2 aria-[current]:ring-night ${answered(run.answers[x.id]) ? 'border-night bg-night text-ink' : 'border-night/15 bg-white'} ${ring}`}>
                  {i + 1}{run.review[x.id] && <span aria-hidden className="absolute -top-1 -right-1 size-3 rounded-full border-2 border-white bg-warning" />}
                </button>
              ))}
            </nav>
            <p className="text-xs text-night/50">Filled: answered. Dot: marked for review.</p>
            <Button className="w-full" onClick={() => setAsking(true)}>Submit</Button>
          </Card>
        </div>
      )}
    </div>,
    document.body,
  )
}
