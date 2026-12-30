/* One assessment: who took it, each attempt, marking, and releasing results. */
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Progress } from '../../../../components/portal/ui'
import { TYPE_NAMES, autoMarked, autoOf, correct, tried, triesOf } from '../../../../assessments/model'
import { QuestionBody, answered } from '../../../../assessments/Player'
import { average, examMax, examResult, examStatus, niceWhen } from '../../lib/grades'
import { simulateAttempts } from '../../services/demo'
import { confirm } from '../../services/notify'
import { updateClass } from '../../services/teacherApi'
import { Bar, Chip, MarkInput, Stats, Table, field, link, note } from '../kit'
import Panel from '../content/Panel'
import { ScoreChart } from '../lazyCharts'

export default function Results({ cls, exam, students, back }) {
  const [open, setOpen] = useState(null)
  const max = examMax(exam)
  const state = examStatus(exam)
  const change = (fn, text) => updateClass(cls.id, (c) => fn(c.exams.find((e) => e.id === exam.id)), text)
  const rows = students.map((s) => ({ s, w: exam.work[s.id], r: examResult(exam, s.id) }))
  const taken = rows.filter((x) => tried(x.w))
  const scores = taken.filter((x) => !x.r.pending && x.r.score != null).map((x) => x.r.score)
  const pending = taken.filter((x) => x.r.pending)
  const mean = scores.length ? average(scores) : null
  const blocked = state === 'Scheduled' || state === 'Ongoing' ? 'Results can be published after the end time.' : pending.length ? `${pending.length} still to mark.` : !taken.length ? 'No attempts yet.' : ''
  const answeredBy = taken.filter((x) => x.w.answers)
  const current = open && rows.find((x) => x.s.id === open)

  return (
    <div className="space-y-3">
      <button type="button" onClick={back} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> Back to assessments</button>
      <Bar>
        <div className="mr-auto"><h3 className="font-display text-lg font-semibold">{exam.title}</h3><p className={note}>{exam.kind === 'Quiz' ? 'Quiz' : 'Examination'}, {state.toLowerCase()}, out of {max}</p></div>
        {state !== 'Scheduled' && state !== 'Draft' && students.some((s) => !exam.work[s.id]) && <Button variant="light" onClick={() => simulateAttempts(cls.id, exam.id)}>Add sample attempts</Button>}
        {exam.results
          ? <Button variant="light" onClick={() => change((e) => { e.results = false }, `Withdrew results of ${exam.title}`)}>Withdraw results</Button>
          : <Button disabled={Boolean(blocked)} onClick={async () => await confirm(`Publish results of “${exam.title}”?`, 'Students will see their marks, the answers and your feedback.', 'Publish') && change((e) => { e.results = true }, `Published results of ${exam.title}`)}>Publish results</Button>}
      </Bar>
      {!exam.results && blocked && <p className={`text-right ${note}`}>{blocked}</p>}

      <Stats items={[['Participation', `${taken.length} of ${students.length}`], ['To mark', pending.length], ['Class average', mean == null ? '-' : `${mean}/${max}`], ['Highest', scores.length ? `${Math.max(...scores)}/${max}` : '-']]} />
      {scores.length > 0 && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card><p className="mb-2 text-sm font-semibold">Score distribution</p><ScoreChart scores={scores.map((v) => (v / max) * 100)} /></Card>
          <Card>
            <p className="mb-2 text-sm font-semibold">How each objective question went</p>
            <ul className="max-h-56 space-y-2 overflow-y-auto text-sm">
              {exam.questions.map((q, i) => {
                if (!autoMarked(q) || !answeredBy.length) return null
                const share = Math.round((answeredBy.filter((x) => correct(q, x.w.answers[q.id])).length / answeredBy.length) * 100)
                return <li key={q.id}><p className="mb-1 flex justify-between gap-2"><span className="truncate">{i + 1}. {q.text}</span><span className="shrink-0 tabular-nums">{share}%</span></p><Progress value={share} label={`Question ${i + 1}: ${share}% correct`} /></li>
              })}
            </ul>
          </Card>
        </div>
      )}

      {current && <Review key={current.s.id} exam={exam} student={current.s} change={change} onClose={() => setOpen(null)} next={pending.find((x) => x.s.id !== current.s.id)?.s.id} goto={setOpen} />}

      <Table head={['Student', 'Status', 'Attempts', 'Score', '']} empty="Add students first." rows={rows.map(({ s, w, r }) => {
        const n = triesOf(w).length
        return {
          key: s.id,
          sort: [s.name, undefined, n, r.score ?? -1],
          cells: [
            <><span className="block font-medium">{s.name}</span><span className="text-xs text-night/50">{s.register}</span></>,
            w?.live ? <Chip tone="warn">In progress</Chip> : w?.answers ? <Chip tone={r.pending ? 'warn' : 'good'}>{r.pending ? 'Needs marking' : 'Evaluated'}</Chip> : w?.marks != null ? <Chip>Entered by hand</Chip> : <Chip>Not attempted</Chip>,
            `${n} of ${exam.attempts}`,
            r.score == null ? '-' : <strong>{r.score}/{max}</strong>,
            w?.answers ? <button type="button" className={link} onClick={() => setOpen(s.id)}>{r.pending ? 'Evaluate' : 'Review'}</button>
              : w?.live || state === 'Scheduled' || state === 'Draft' ? null : <MarkInput label={`Marks for ${s.name}`} max={max} value={w?.marks} onSave={(v) => change((e) => { if (v == null) delete e.work[s.id]; else e.work[s.id] = { marks: v } }, `${s.name}, ${exam.title}: entered ${v ?? 'nothing'}`)} />,
          ],
        }
      })} />
      <p className={note}>Objective answers are marked automatically. For a paper examination, type the total in the last column.</p>
    </div>
  )
}

function Review({ exam, student, change, onClose, next, goto }) {
  const w = exam.work[student.id]
  const tries = triesOf(w)
  const counted = w.counted ?? tries.length - 1
  const [pick, setPick] = useState(counted)
  const attempt = pick === counted ? w : tries[pick]
  const answers = attempt?.answers ?? {}
  const marking = pick === counted
  /* marks and feedback go on the attempt that counts, and on its copy in the list */
  const put = (key, qid, value, text) => change((e) => {
    const x = e.work[student.id]
    x[key] = { ...x[key], [qid]: value }
    if (value == null || value === '') delete x[key][qid]
    if (x.tries) x.tries[counted][key] = x[key]
    delete x.marks
  }, text)
  const r = examResult(exam, student.id)

  return (
    <Panel title={`${student.name}: ${r.score ?? 0}/${examMax(exam)}${r.pending ? ' so far' : ''}`} onClose={onClose}>
      {tries.length > 1 && (
        <label className="mb-3 flex flex-wrap items-center gap-2 text-sm">Attempt
          <select value={pick} onChange={(e) => setPick(+e.target.value)} className={`${field} !mt-0 !h-9 !w-auto`}>{tries.map((t, i) => <option key={i} value={i}>{i + 1}, {niceWhen(t.at)}, objective {autoOf(exam.questions, t.answers)}{i === counted ? ', counts' : ''}</option>)}</select>
        </label>
      )}
      <ol className="space-y-5 text-sm">
        {exam.questions.map((q, i) => {
          const auto = autoMarked(q)
          const given = answers[q.id]
          const right = auto && correct(q, given)
          return (
            <li key={q.id} className="border-t border-night/8 pt-4">
              <p className={`mb-1 flex justify-between gap-2 ${note}`}><span>{i + 1}. {TYPE_NAMES[q.type]}</span>{auto ? <Chip tone={right ? 'good' : 'bad'}>{right ? q.marks : 0}/{q.marks}</Chip> : <span>{q.marks} marks</span>}</p>
              <QuestionBody q={q} />
              <p className="mt-2 rounded-2xl bg-night/5 p-3 whitespace-pre-wrap">{!answered(given) ? 'Not answered' : q.options.length ? q.options[given] : given}</p>
              {auto && !right && <p className={`mt-1 ${note}`}>Correct: {q.options.length ? q.options[q.answer] : String(q.answer).split('|').join(' or ')}</p>}
              {!auto && (
                <div className="mt-2 space-y-2">
                  {q.answer && <p className="rounded-2xl bg-success/20 p-3"><span className="font-medium">Model answer: </span>{q.answer}</p>}
                  <p className="flex flex-wrap items-center gap-2">Marks {marking ? <MarkInput live label={`Marks for question ${i + 1}`} max={q.marks} value={w.manual?.[q.id]} onSave={(v) => put('manual', q.id, v)} /> : <strong>{attempt.manual?.[q.id] ?? '-'}</strong>} out of {q.marks}</p>
                  {marking && <input aria-label={`Feedback for question ${i + 1}`} placeholder="Feedback for the student (optional)" defaultValue={w.feedback?.[q.id] ?? ''} onBlur={(e) => e.target.value !== (w.feedback?.[q.id] ?? '') && put('feedback', q.id, e.target.value)} className={`${field} !mt-0`} />}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2 border-t border-night/8 pt-4">
        {next && <Button onClick={() => goto(next)}>Next to mark</Button>}
        <Button variant="light" onClick={onClose}>Done</Button>
      </div>
    </Panel>
  )
}
