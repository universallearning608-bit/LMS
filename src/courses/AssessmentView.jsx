/* A quiz, coding assignment or project: attempt it, then see the result and feedback. */
import { Check, Play, X } from 'lucide-react'
import { useState } from 'react'
import { Button, Card } from '../components/portal/ui'
import { Answer, QuestionBody, answered } from '../assessments/Player'
import { runTests } from '../content/run'
import { autoMarked, correct } from '../content/model'
import { ASSESSMENT_TYPES, autoScore, needsMarking, passed, percentOf, totalMarks, uid } from './model'

export default function AssessmentView({ assessment: a, tries = [], onSubmit }) {
  const [running, setRunning] = useState(false)
  const last = tries.at(-1)
  const left = a.attempts ? a.attempts - tries.length : Infinity
  const waiting = last?.status === 'pending'
  return (
    <div className="space-y-3">
      <Card className="space-y-2">
        <p className="text-sm text-night/55">{ASSESSMENT_TYPES[a.type]}. {totalMarks(a)} marks, pass at {a.pass}%. {a.attempts ? `${Math.max(0, left)} of ${a.attempts} attempts left.` : 'Unlimited attempts.'}</p>
        {a.instructions && <p className="text-sm whitespace-pre-wrap">{a.instructions}</p>}
        {passed(a, tries) && <p className="inline-flex items-center gap-2 rounded-full bg-success/25 px-3 py-1.5 text-sm font-semibold"><Check size={15} aria-hidden /> Passed</p>}
        {!running && !waiting && left > 0 && <Button onClick={() => setRunning(true)}>{tries.length ? 'Try again' : 'Start'}</Button>}
        {waiting && <p className="text-sm font-medium">Submitted. Your instructor will mark it.</p>}
      </Card>
      {running && <Attempt a={a} previous={last} onCancel={() => setRunning(false)} onDone={(t) => { onSubmit({ id: uid(), at: new Date().toISOString(), marks: {}, feedback: '', ...t }); setRunning(false) }} />}
      {!running && tries.length > 0 && <Results a={a} tries={tries} />}
    </div>
  )
}

function Attempt({ a, previous, onDone, onCancel }) {
  const [answers, setAnswers] = useState({})
  const [text, setText] = useState(a.type === 'coding' ? previous?.text ?? a.starter : '')
  const [checks, setChecks] = useState(null)
  const [busy, setBusy] = useState(false)
  const ready = a.type === 'quiz' ? a.questions.every((q) => answered(answers[q.id])) : text.trim() && (a.type !== 'coding' || text !== a.starter)

  const submit = async () => {
    if (a.type === 'quiz') return onDone({ answers, score: autoScore(a, answers), status: needsMarking(a) ? 'pending' : 'graded' })
    if (a.type === 'project') return onDone({ text: text.trim(), score: 0, status: 'pending' })
    setBusy(true)
    const out = await runTests(text, a.tests)
    setBusy(false)
    onDone({ text, score: Math.round((a.marks * out.filter((r) => r.pass).length) / a.tests.length), status: 'graded' })
  }

  return (
    <div className="space-y-3">
      {a.type === 'quiz' && a.questions.map((q, i) => (
        <Card key={q.id} className="space-y-3">
          <p className="text-xs text-night/55">Question {i + 1} of {a.questions.length}, {q.marks} marks</p>
          <div><QuestionBody q={q} /></div>
          <Answer q={q} n={i + 1} value={answers[q.id]} onChange={(v) => setAnswers((x) => ({ ...x, [q.id]: v }))} />
        </Card>
      ))}
      {a.type === 'project' && <textarea aria-label="Your work" rows={10} placeholder="Describe your work and paste links to anything you built" value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-2xl border border-night/12 bg-white p-4 text-sm focus-visible:outline-2 focus-visible:outline-night" />}
      {a.type === 'coding' && (
        <Card className="space-y-3">
          <textarea aria-label="Your code (JavaScript)" spellCheck={false} rows={12} value={text} onChange={(e) => { setText(e.target.value); setChecks(null) }} className="w-full rounded-2xl bg-night p-4 font-mono text-sm text-ink focus-visible:outline-2 focus-visible:outline-mint" />
          <Button variant="light" disabled={busy} onClick={async () => { setBusy(true); setChecks(await runTests(text, a.tests)); setBusy(false) }}><Play size={14} aria-hidden /> Run tests</Button>
          <ul className="divide-y divide-night/8 text-sm">
            {a.tests.map((t, i) => <li key={t.id} className="flex items-center gap-2 py-2">{checks ? (checks[i].pass ? <Check size={15} className="text-mint-deep" aria-label="Passed" /> : <X size={15} className="text-[#a4452b]" aria-label="Failed" />) : <span className="size-2 rounded-full bg-night/20" />}<span><code>{t.call}</code> should give <code>{t.expect}</code>{checks && !checks[i].pass && <span className="text-night/55">, got {checks[i].got}</span>}</span></li>)}
          </ul>
        </Card>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={!ready || busy} onClick={submit}>Submit</Button>
        <Button variant="light" onClick={onCancel}>Cancel</Button>
        {!ready && <p className="text-sm text-night/55">{a.type === 'quiz' ? 'Answer every question to submit.' : 'Add your work to submit.'}</p>}
      </div>
    </div>
  )
}

function Results({ a, tries }) {
  const t = tries.at(-1)
  return (
    <Card className="space-y-3">
      <h3 className="font-display text-base font-semibold">Your result</h3>
      {t.status === 'pending'
        ? <p className="text-sm text-night/60">Waiting to be marked.</p>
        : <p className="font-display text-3xl font-semibold tabular-nums">{t.score}<span className="text-base text-night/50"> / {totalMarks(a)}, {percentOf(a, t)}%</span></p>}
      {t.feedback && <p className="rounded-2xl bg-night/5 px-4 py-3 text-sm whitespace-pre-wrap"><span className="block text-xs font-semibold text-night/50">Feedback</span>{t.feedback}</p>}
      {a.type === 'quiz' && t.status === 'graded' && (
        <ol className="divide-y divide-night/8 text-sm">
          {a.questions.map((q) => {
            const ok = autoMarked(q) ? correct(q, t.answers[q.id]) : null
            return (
              <li key={q.id} className="py-3">
                <p className="font-medium">{q.text}</p>
                <p className="text-night/65">You answered: {q.options.length ? q.options[t.answers[q.id]] ?? 'nothing' : t.answers[q.id] ?? 'nothing'}</p>
                {ok === false && q.options.length > 0 && <p className="text-night/65">Correct answer: {q.options[q.answer]}</p>}
                {ok !== null ? <p className={`text-xs font-semibold ${ok ? 'text-mint-deep' : 'text-[#a4452b]'}`}>{ok ? 'Correct' : 'Not correct'}</p> : <p className="text-xs text-night/50">{t.marks[q.id] ?? 0} of {q.marks} marks</p>}
                {q.explanation && <p className="text-xs text-night/55">{q.explanation}</p>}
              </li>
            )
          })}
        </ol>
      )}
      {tries.length > 1 && <p className="text-xs text-night/50">Attempts so far: {tries.map((x) => (x.status === 'graded' ? `${percentOf(a, x)}%` : 'pending')).join(', ')}</p>}
    </Card>
  )
}
