import { ArrowLeft, ArrowRight, Check, Play, RotateCcw, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../components/portal/ui'
import { runTests } from './run'

const box = 'rounded-2xl border border-night/12 bg-white px-4 text-sm'

function Flashcards({ item, onDone }) {
  const [at, setAt] = useState(0)
  const [turned, setTurned] = useState(false)
  const card = item.cards[at]
  if (!card) return null
  const go = (by) => { setAt(at + by); setTurned(false) }
  return (
    <div>
      <button type="button" onClick={() => { setTurned(!turned); if (at === item.cards.length - 1) onDone() }} className="grid min-h-48 w-full place-items-center rounded-3xl border border-night/10 bg-white p-8 text-center focus-visible:outline-2 focus-visible:outline-night aria-pressed:bg-night aria-pressed:text-ink" aria-pressed={turned}>
        <span><span className="block font-display text-xl font-semibold">{turned ? card.back : card.front}</span><span className="mt-3 block text-xs opacity-50">{turned ? 'Answer. Click to turn back.' : 'Click to show the answer'}</span></span>
      </button>
      <div className="mt-3 flex items-center justify-between">
        <Button variant="light" disabled={at === 0} onClick={() => go(-1)}><ArrowLeft size={15} aria-hidden /> Previous</Button>
        <span className="text-sm text-night/55 tabular-nums">{at + 1} of {item.cards.length}</span>
        <Button variant="light" disabled={at === item.cards.length - 1} onClick={() => go(1)}>Next <ArrowRight size={15} aria-hidden /></Button>
      </div>
    </div>
  )
}

function Matching({ item, onDone }) {
  const [picked, setPicked] = useState({})
  const [checked, setChecked] = useState(false)
  const choices = item.pairs.map((p) => p.right).sort((a, b) => a.localeCompare(b))
  const right = item.pairs.filter((p) => picked[p.id] === p.right).length
  return (
    <div className="space-y-2">
      {item.pairs.map((p) => (
        <div key={p.id} className="grid items-center gap-2 sm:grid-cols-[1fr_1fr_1.5rem]">
          <span className={`${box} py-2.5 font-medium`}>{p.left}</span>
          <select aria-label={`Match for ${p.left}`} value={picked[p.id] ?? ''} onChange={(e) => { setPicked({ ...picked, [p.id]: e.target.value }); setChecked(false) }} className={`${box} h-11`}>
            <option value="">Choose</option>
            {choices.map((c) => <option key={c}>{c}</option>)}
          </select>
          {checked && (picked[p.id] === p.right ? <Check size={18} className="text-mint-deep" aria-label="Correct" /> : <X size={18} className="text-[#a4452b]" aria-label="Not correct" />)}
        </div>
      ))}
      <Button disabled={Object.values(picked).filter(Boolean).length < item.pairs.length} onClick={() => { setChecked(true); if (right === item.pairs.length) onDone() }}>Check matches</Button>
      {checked && <p role="status" className="text-sm text-night/60">{right} of {item.pairs.length} correct.</p>}
    </div>
  )
}

function Coding({ item, value, onSave, onDone }) {
  const [code, setCode] = useState(value?.code ?? item.starter)
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    const out = await runTests(code, item.tests)
    setResults(out)
    setBusy(false)
    onSave({ code })
    if (out.every((r) => r.pass)) onDone()
  }
  return (
    <div className="space-y-3">
      <textarea aria-label="Your code (JavaScript)" spellCheck={false} rows={10} value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-2xl bg-night p-4 font-mono text-sm text-ink focus-visible:outline-2 focus-visible:outline-mint" />
      <div className="flex gap-2">
        <Button onClick={run} disabled={busy}><Play size={14} aria-hidden /> Run tests</Button>
        <Button variant="light" onClick={() => { setCode(item.starter); setResults(null) }}><RotateCcw size={14} aria-hidden /> Reset</Button>
      </div>
      <ul className="divide-y divide-night/8 text-sm">
        {item.tests.map((t, i) => (
          <li key={t.id} className="flex items-start gap-2 py-2">
            {results ? (results[i].pass ? <Check size={16} className="mt-0.5 text-mint-deep" aria-label="Passed" /> : <X size={16} className="mt-0.5 text-[#a4452b]" aria-label="Failed" />) : <span className="mt-1.5 size-2 rounded-full bg-night/20" />}
            <span><code className="font-mono text-[13px]">{t.call}</code> should give <code className="font-mono text-[13px]">{t.expect}</code>{results && !results[i].pass && <span className="block text-night/55">Got: {results[i].got}</span>}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-night/45">JavaScript only. Code runs in your browser.</p>
    </div>
  )
}

const cell = (tone) => `grid h-11 min-w-11 place-items-center rounded-xl border px-2 text-sm font-semibold tabular-nums ${tone}`
const sorted = [3, 8, 12, 17, 21, 29, 34, 42, 51]

function searchSteps(target) {
  const steps = []
  let lo = 0
  let hi = sorted.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const found = sorted[mid] === target
    steps.push({ values: sorted, range: [lo, hi], on: [mid], text: found ? `Found ${target} at position ${mid}.` : `Middle is ${sorted[mid]}. ${sorted[mid] < target ? 'Search the right half.' : 'Search the left half.'}` })
    if (found) return steps
    if (sorted[mid] < target) lo = mid + 1
    else hi = mid - 1
  }
  steps.push({ values: sorted, range: [1, 0], on: [], text: `${target} is not in the list.` })
  return steps
}

function sortSteps() {
  const a = [29, 8, 42, 3, 17, 12]
  const steps = [{ values: [...a], on: [], text: 'Unsorted list.' }]
  for (let end = a.length - 1; end > 0; end--) {
    for (let i = 0; i < end; i++) {
      const swap = a[i] > a[i + 1]
      if (swap) [a[i], a[i + 1]] = [a[i + 1], a[i]]
      steps.push({ values: [...a], on: [i, i + 1], text: swap ? `Swapped into ${a[i]}, ${a[i + 1]}.` : `${a[i]} and ${a[i + 1]} are already in order.` })
    }
  }
  steps.push({ values: [...a], on: [], text: 'Sorted.' })
  return steps
}

function Stepper({ sim, onDone }) {
  const [target, setTarget] = useState(34)
  const [at, setAt] = useState(0)
  const steps = sim === 'sort' ? sortSteps() : searchSteps(target)
  const step = steps[Math.min(at, steps.length - 1)]
  const next = () => { setAt(at + 1); if (at + 2 >= steps.length) onDone() }
  return (
    <div>
      {sim === 'search' && <label className="mb-3 flex items-center gap-2 text-sm">Look for <select value={target} onChange={(e) => { setTarget(+e.target.value); setAt(0) }} className={`${box} h-10`}>{[...sorted, 20, 60].map((n) => <option key={n}>{n}</option>)}</select></label>}
      <div className="flex flex-wrap gap-1.5">
        {step.values.map((n, i) => <span key={i} className={cell(step.on.includes(i) ? 'border-night bg-night text-mint' : step.range && (i < step.range[0] || i > step.range[1]) ? 'border-night/8 text-night/25' : 'border-night/15 bg-white')}>{n}</span>)}
      </div>
      <p role="status" className="mt-3 text-sm">{step.text}</p>
      <div className="mt-3 flex items-center gap-2">
        <Button onClick={next} disabled={at >= steps.length - 1}>Next step</Button>
        <Button variant="light" onClick={() => setAt(0)}>Start again</Button>
        <span className="ml-auto text-xs text-night/45 tabular-nums">Step {Math.min(at, steps.length - 1) + 1} of {steps.length}</span>
      </div>
    </div>
  )
}

function StackQueue({ onDone }) {
  const [list, setList] = useState([4, 9])
  const [next, setNext] = useState(15)
  const [log, setLog] = useState('Push a few values, then remove from each end.')
  const [used, setUsed] = useState([])
  const take = (from) => {
    if (!list.length) return
    const v = from === 'top' ? list.at(-1) : list[0]
    setList(from === 'top' ? list.slice(0, -1) : list.slice(1))
    setLog(from === 'top' ? `Stack pop removed ${v}, the newest value.` : `Queue dequeue removed ${v}, the oldest value.`)
    const seen = [...new Set([...used, from])]
    setUsed(seen)
    if (seen.length === 2) onDone()
  }
  return (
    <div>
      <div className="flex min-h-11 flex-wrap items-center gap-1.5">{list.map((n, i) => <span key={i} className={cell('border-night/15 bg-white')}>{n}</span>)}{!list.length && <span className="text-sm text-night/45">Empty</span>}</div>
      <p role="status" className="mt-3 text-sm">{log}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={list.length >= 9} onClick={() => { setList([...list, next]); setNext(next + 7) }}>Add {next}</Button>
        <Button variant="light" onClick={() => take('top')}>Pop (stack)</Button>
        <Button variant="light" onClick={() => take('front')}>Dequeue (queue)</Button>
      </div>
    </div>
  )
}

export default function Activity({ item, value, onSave }) {
  const done = () => onSave({ done: true })
  return (
    <div className="space-y-4">
      {item.instructions && <p className="text-sm whitespace-pre-wrap text-night/70">{item.instructions}</p>}
      {item.kind === 'flashcards' && <Flashcards item={item} onDone={done} />}
      {item.kind === 'matching' && <Matching item={item} onDone={done} />}
      {item.kind === 'coding' && <Coding item={item} value={value} onSave={onSave} onDone={done} />}
      {item.kind === 'simulation' && (item.sim === 'stack' ? <StackQueue onDone={done} /> : <Stepper sim={item.sim} onDone={done} />)}
    </div>
  )
}
