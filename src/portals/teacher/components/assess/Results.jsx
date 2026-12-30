/* One assessment: who took it, each attempt, marking, and releasing results. */
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Drawer, Progress, Tabs } from '../../../../components/portal/ui'
import { EVENT_NAMES, TYPE_NAMES, answerText, attemptsFor, autoMarked, autoOf, correct, keyText, logEvent, paperOf, resumesLeft, stamp, submitLive, tried, triesOf } from '../../../../assessments/model'
import { RubricGrader, RubricView } from '../../../../components/grading/Rubric'
import { QuestionBody, answered } from '../../../../assessments/Player'
import { average, examMax, examResult, examStatus, niceWhen } from '../../lib/grades'
import { simulateAttempts } from '../../services/demo'
import { confirm } from '../../services/notify'
import { csv, download } from '../../lib/office'
import { updateClass } from '../../services/teacherApi'
import { Bar, Chip, FormDrawer, MarkInput, Pick, Stats, Table, field, link, note } from '../kit'
import Panel from '../content/Panel'
import { ScoreChart } from '../lazyCharts'

export default function Results({ cls, exam, students, back }) {
  const [open, setOpen] = useState(null)
  const [tab, setTab] = useState('results')
  const [who, setWho] = useState(null)
  const [granting, setGranting] = useState(null)
  const max = examMax(exam)
  const state = examStatus(exam)
  const change = (fn, text, reason) => updateClass(cls.id, (c) => fn(c.exams.find((e) => e.id === exam.id)), text, reason)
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

      <Tabs label="View" value={tab} onChange={setTab} options={[['results', 'Results'], ['activity', 'Activity']]} />
      {tab === 'activity' && <Activity exam={exam} students={students} onStudent={setWho} />}
      {tab === 'results' && <>
      <Stats items={[['Participation', `${taken.length} of ${students.length}`], ['To mark', pending.length], ['Class average', mean == null ? '-' : `${mean}/${max}`], ['Highest', scores.length ? `${Math.max(...scores)}/${max}` : '-']]} />
      {scores.length > 0 && (
        <div className="grid gap-3 *:min-w-0 lg:grid-cols-2">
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
            `${n} of ${attemptsFor(exam, s.id)}`,
            r.score == null ? '-' : <strong>{r.score}/{max}</strong>,
            <span className="flex flex-wrap items-center justify-end gap-3">
              {w?.answers && !w.live && <button type="button" className={link} onClick={() => setOpen(s.id)}>{r.pending ? 'Evaluate' : 'Review'}</button>}
              {!w?.answers && !w?.live && state !== 'Scheduled' && state !== 'Draft' && <MarkInput label={`Marks for ${s.name}`} max={max} value={w?.marks} onSave={(v) => change((e) => { if (v == null) delete e.work[s.id]; else e.work[s.id] = { marks: v } }, `${s.name}, ${exam.title}: entered ${v ?? 'nothing'}`)} />}
              {w?.live && <>
                <span className={note}>{resumesLeft(exam, w.live) === Infinity ? 'Can resume' : `${Math.max(0, resumesLeft(exam, w.live))} resumes left`}</span>
                <button type="button" className={link} onClick={() => change((e) => { const live = e.work[s.id].live; live.granted = (live.granted ?? 0) + 1 - Math.min(0, resumesLeft(e, live)); logEvent(e, s.id, 'granted') }, `Allowed ${s.name} to resume ${exam.title}`)}>Allow resume</button>
                <button type="button" className={link} onClick={async () => await confirm(`Submit ${s.name}’s attempt now?`, 'The answers saved so far are submitted.', 'Submit') && change((e) => submitLive(e, s.id), `Submitted ${s.name}’s attempt at ${exam.title}`)}>Submit now</button>
              </>}
              {state !== 'Scheduled' && state !== 'Draft' && n >= attemptsFor(exam, s.id) && !w?.live && <button type="button" className={link} onClick={() => setGranting(s)}>Extra attempt</button>}
              {exam.events?.[s.id]?.length > 0 && <button type="button" className={link} onClick={() => setWho(s.id)}>Timeline</button>}
            </span>,
          ],
        }
      })} />
      <p className={note}>Objective answers are marked automatically. For a paper examination, type the total in the last column.</p>
      </>}
      {who && <Drawer title={`${students.find((s) => s.id === who)?.name}: activity`} onClose={() => setWho(null)}>
        <ol className="space-y-2 border-l border-night/12 pl-4 text-sm">
          {(exam.events?.[who] ?? []).map((x, i) => <li key={i}><span className="block font-medium">{EVENT_NAMES[x.type]}{x.detail && `: ${x.detail}`}</span><span className="text-xs text-night/50">{niceWhen(x.at)}</span></li>)}
        </ol>
        {!exam.events?.[who]?.length && <p className={note}>Nothing recorded.</p>}
      </Drawer>}
      {granting && <FormDrawer title={`Extra attempt for ${granting.name}`} submit="Give attempt" onClose={() => setGranting(null)}
        initial={{ until: exam.end > stamp() ? exam.end : stamp(new Date(Date.now() + 86400000)) }}
        fields={[{ name: 'until', label: 'Open for this student until', type: 'datetime-local', required: true, check: (v) => v <= stamp() && 'Choose a time in the future.' }, { name: 'reason', label: 'Reason', required: true }]}
        onSubmit={({ until, reason }) => change((e) => {
          e.extra = { ...e.extra, [granting.id]: (e.extra?.[granting.id] ?? 0) + 1 }
          e.until = { ...e.until, [granting.id]: until }
          logEvent(e, granting.id, 'extra', reason)
        }, `Extra attempt at ${exam.title} for ${granting.name}: ${reason}`)} />}
    </div>
  )
}

function Activity({ exam, students, onStudent }) {
  const [sid, setSid] = useState('')
  const [type, setType] = useState('')
  const name = (id) => students.find((s) => s.id === id)?.name ?? 'Removed student'
  const all = Object.entries(exam.events ?? {}).flatMap(([id, list]) => list.map((x, i) => ({ ...x, sid: id, key: `${id}-${i}` }))).sort((a, b) => b.at.localeCompare(a.at))
  const shown = all.filter((x) => (!sid || x.sid === sid) && (!type || x.type === type))
  return (
    <div className="space-y-3">
      <p className={note}>Prototype log: recorded in this browser only. It shows what happened on screen and is not proof of misconduct.</p>
      <Bar>
        <div className="mr-auto flex flex-wrap gap-2">
          <Pick label="Student" value={sid} onChange={setSid} options={[['', 'All students'], ...students.map((s) => [s.id, s.name])]} />
          <Pick label="Event" value={type} onChange={setType} options={[['', 'All events'], ...Object.entries(EVENT_NAMES)]} />
        </div>
        <Button variant="light" disabled={!shown.length} onClick={() => download(`${exam.title} activity.csv`, csv([['When', 'Student', 'Event', 'Detail'], ...shown.map((x) => [x.at, name(x.sid), EVENT_NAMES[x.type], x.detail])]))}>Export CSV</Button>
      </Bar>
      <Table head={['When', 'Student', 'Event', 'Detail']} empty="No activity recorded yet." rows={shown.slice(0, 200).map((x) => ({
        key: x.key,
        cells: [<span className="whitespace-nowrap">{niceWhen(x.at)}</span>, <button type="button" className={link} onClick={() => onStudent(x.sid)}>{name(x.sid)}</button>, <Chip tone={['hidden', 'code', 'blocked'].includes(x.type) ? 'warn' : 'plain'}>{EVENT_NAMES[x.type]}</Chip>, x.detail],
      }))} />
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
  const [reason, setReason] = useState('')
  const [comment, setComment] = useState(w.comment ?? '')
  const locked = exam.results && !reason.trim()
  const paper = paperOf(exam, attempt)
  /* marks and feedback go on the attempt that counts, and on its copy in the list */
  const put = (values, why = reason.trim()) => change((e) => {
    const x = e.work[student.id]
    for (const [key, qid, value] of values) {
      if (qid == null) x[key] = value
      else {
        x[key] = { ...x[key], [qid]: value }
        if (value == null || value === '') delete x[key][qid]
      }
      if (x.tries) x.tries[counted][key] = x[key]
    }
    delete x.marks
  }, undefined, why || `Marked ${exam.title}`)
  const score = (q, id, value) => {
    const next = { ...w.rubric?.[q.id], [id]: value }
    const all = q.rubric.every((r) => next[r.id] != null)
    /* the question's mark changes only once every criterion is filled in */
    put([['rubric', q.id, next], ...all ? [['manual', q.id, q.rubric.reduce((n, r) => n + next[r.id], 0)]] : []])
  }
  const r = examResult(exam, student.id)

  return (
    <Panel title={`${student.name}: ${r.score ?? 0}/${examMax(exam)}${r.pending ? ' so far' : ''}`} onClose={onClose}>
      {tries.length > 1 && (
        <label className="mb-3 flex flex-wrap items-center gap-2 text-sm">Attempt
          <select value={pick} onChange={(e) => setPick(+e.target.value)} className={`${field} !mt-0 !h-9 !w-auto`}>{tries.map((t, i) => <option key={i} value={i}>{i + 1}, {niceWhen(t.at)}, objective {autoOf(exam.questions, t.answers)}{i === counted ? ', counts' : ''}</option>)}</select>
        </label>
      )}
      <ol className="space-y-5 text-sm">
        {paper.map((q, i) => {
          const auto = autoMarked(q)
          const given = answers[q.id]
          const right = auto && correct(q, given)
          return (
            <li key={q.id} className="border-t border-night/8 pt-4">
              <p className={`mb-1 flex justify-between gap-2 ${note}`}><span>{i + 1}. {TYPE_NAMES[q.type]}</span>{auto ? <Chip tone={right ? 'good' : 'bad'}>{right ? q.marks : 0}/{q.marks}</Chip> : <span>{q.marks} marks</span>}</p>
              <QuestionBody q={q} />
              <p className="mt-2 rounded-2xl bg-night/5 p-3 whitespace-pre-wrap">{!answered(given) ? 'Not answered' : answerText(q, given)}</p>
              {auto && !right && <p className={`mt-1 whitespace-pre-wrap ${note}`}>Correct: {keyText(q)}</p>}
              {!auto && (
                <div className="mt-2 space-y-2">
                  {q.answer && <p className="rounded-2xl bg-success/20 p-3"><span className="font-medium">Model answer: </span>{q.answer}</p>}
                  {q.rubric?.length > 0 && marking && <fieldset disabled={locked} className="disabled:opacity-50"><RubricGrader rubric={q.rubric} scores={w.rubric?.[q.id] ?? {}} onScore={(id, v) => score(q, id, v)} /></fieldset>}
                  {q.rubric?.length > 0 && !marking && <RubricView rubric={q.rubric} scores={attempt.rubric?.[q.id] ?? {}} />}
                  <p className="flex flex-wrap items-center gap-2">Marks {marking && !q.rubric?.length && !locked ? <MarkInput live label={`Marks for question ${i + 1}`} max={q.marks} value={w.manual?.[q.id]} onSave={(v) => put([['manual', q.id, v]])} /> : <strong>{(marking ? w.manual?.[q.id] : attempt.manual?.[q.id]) ?? '-'}</strong>} out of {q.marks}</p>
                  {marking && <input aria-label={`Feedback for question ${i + 1}`} placeholder="Feedback for the student (optional)" defaultValue={w.feedback?.[q.id] ?? ''} onBlur={(e) => e.target.value !== (w.feedback?.[q.id] ?? '') && put([['feedback', q.id, e.target.value]])} className={`${field} !mt-0`} />}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      {marking && <textarea aria-label="Overall comment" rows={3} placeholder="Overall comment for the student (optional)" value={comment} onChange={(e) => setComment(e.target.value)} onBlur={() => comment !== (w.comment ?? '') && put([['comment', null, comment]])} className={`${field} !h-auto py-3`} />}
      {exam.results && marking && <label className="mt-3 block text-sm font-medium">Reason for changing published marks<input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Needed before marks can change" className={field} /></label>}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-night/8 pt-4">
        {next && <Button onClick={() => goto(next)}>Next to mark</Button>}
        <Button variant="light" onClick={onClose}>Done</Button>
      </div>
    </Panel>
  )
}
