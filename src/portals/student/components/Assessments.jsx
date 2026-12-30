/* The quizzes and examinations teachers have set for this student: instructions, attempt, result. */
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { RubricView } from '../../../components/grading/Rubric'
import { TYPE_NAMES, answerText, applyPatch, attemptsFor, autoMarked, correct, countOf, endFor, keyText, logEvent, newRun, overdue, paperOf, resumesLeft, settle, submitLive, tried, triesOf } from '../../../assessments/model'
import Player, { QuestionBody, answered } from '../../../assessments/Player'
import { examMax, examResult, finalMark, gradeItems, niceWhen, nowLocal } from '../../teacher/lib/grades'
import { updateClass, useData } from '../../teacher/services/teacherApi'
import { student } from '../data'
import { Button, ring } from './ui'

const Box = ({ children }) => <section className="space-y-4 rounded-3xl border border-night/8 bg-white p-5">{children}</section>

/* where this student stands with one assessment */
export function standing(e, w, sid) {
  const used = triesOf(w).length
  const now = nowLocal()
  if (w?.live) return { label: 'In progress', act: 'Resume', group: 0 }
  if (e.start > now) return { label: 'Upcoming', act: 'View', group: 1 }
  const allowed = attemptsFor(e, sid)
  if (endFor(e, sid) > now && used < allowed) return { label: used ? `Open, ${allowed - used} attempt left` : 'Open now', act: used ? 'View' : 'Start', group: 0 }
  if (tried(w)) return { label: e.results ? 'Result out' : 'Submitted', act: e.results || e.instant ? 'See result' : 'View', group: 2 }
  return { label: 'Missed', act: 'View', group: 2 }
}

export default function Assessments() {
  const { classes } = useData()
  const register = student.register.toLowerCase()
  const mine = classes.filter((c) => c.status === 'published').flatMap((c) => {
    const me = c.students.find((s) => s.status === 'active' && s.register.trim().toLowerCase() === register)
    return me ? [{ c, sid: me.id }] : []
  })
  const rows = mine.flatMap(({ c, sid }) => c.exams.filter((e) => e.published && !(e.publishAt > nowLocal())).map((e) => ({ c, sid, e, w: e.work[sid], ...standing(e, e.work[sid], sid) })))
  const [openId, setOpenId] = useState(() => new URLSearchParams(window.location.search).get('item'))
  const [playing, setPlaying] = useState(false)
  const row = rows.find((r) => r.e.id === openId)
  const late = mine.filter(({ c }) => c.exams.some((e) => overdue(e).length)).map(({ c }) => c.id).join()

  useEffect(() => { for (const id of late.split(',').filter(Boolean)) updateClass(id, settle) }, [late])

  const edit = (fn) => updateClass(row.c.id, (c) => fn(c.exams.find((e) => e.id === row.e.id)))
  const go = (id) => { setOpenId(id); window.scrollTo(0, 0) }
  const start = () => {
    edit((e) => {
      if (e.work[row.sid]?.live || triesOf(e.work[row.sid]).length >= attemptsFor(e, row.sid)) return
      const run = newRun(e)
      run.ends = Math.min(run.ends, new Date(endFor(e, row.sid)).getTime())
      e.work[row.sid] = { ...e.work[row.sid], live: run }
      delete e.work[row.sid].marks
      logEvent(e, row.sid, 'started', `Attempt ${triesOf(e.work[row.sid]).length + 1}`)
    })
    setPlaying(true)
  }
  const resume = () => {
    if (resumesLeft(row.e, row.w.live) < 1) return edit((e) => logEvent(e, row.sid, 'blocked'))
    edit((e) => {
      const live = e.work[row.sid]?.live
      if (!live) return
      live.resumes = (live.resumes ?? 0) + 1
      logEvent(e, row.sid, 'resumed', `Resume ${live.resumes}`)
    })
    setPlaying(true)
  }

  if (row && playing && row.w?.live) return (
    <Player exam={row.e} initial={row.w.live} stored={row.w.live}
      onSave={(patch, events, tab) => edit((e) => {
        const live = e.work[row.sid]?.live
        if (!live) return
        if (patch) applyPatch(live, patch, tab, e.noBack)
        for (const x of events) logEvent(e, row.sid, x.type, x.detail, new Date(x.at))
      })}
      onSubmit={() => { edit((e) => submitLive(e, row.sid, new Date(), e.work[row.sid]?.live?.ends <= Date.now())); setPlaying(false) }}
      onExit={() => setPlaying(false)} />
  )
  if (row) return <Detail row={row} back={() => go(null)} start={start} resume={resume} />

  if (!rows.length) return <Box><p className="text-sm text-night/60">No online quizzes or examinations have been assigned to you yet.</p></Box>
  return (
    <div className="space-y-5">
      {[['Open to attempt', 0], ['Coming up', 1], ['Done', 2]].map(([title, group]) => {
        const list = rows.filter((r) => r.group === group).sort((a, b) => (group === 2 ? b.e.start.localeCompare(a.e.start) : a.e.start.localeCompare(b.e.start)))
        if (!list.length) return null
        return (
          <section key={title} aria-label={title}>
            <h2 className="mb-2 font-display text-lg font-semibold tracking-tight">{title}</h2>
            <ul className="space-y-2">
              {list.map((r) => (
                <li key={r.c.id + r.e.id}>
                  <button type="button" onClick={() => go(r.e.id)} className={`flex w-full flex-wrap items-center gap-3 rounded-3xl border border-night/8 bg-white p-4 text-left hover:border-night/35 ${ring}`}>
                    <span className="mr-auto min-w-0 basis-60">
                      <span className="block font-semibold">{r.e.title}</span>
                      <span className="block text-xs text-night/55">{r.c.subject}, {r.e.kind === 'Quiz' ? 'quiz' : 'examination'}, {r.e.duration} minutes, {examMax(r.e)} marks</span>
                      <span className="block text-xs text-night/55">{niceWhen(r.e.start)} to {niceWhen(r.e.end)}</span>
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${group === 0 ? 'bg-mint' : 'bg-night/6'}`}>{r.label}</span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium">{r.act}<ArrowRight size={14} aria-hidden /></span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function Detail({ row, back, start, resume }) {
  const { c, e, w, sid } = row
  const [ready, setReady] = useState(false)
  const [code, setCode] = useState('')
  const [wrong, setWrong] = useState(false)
  const used = triesOf(w).length
  const now = nowLocal()
  const allowed = attemptsFor(e, sid)
  const until = endFor(e, sid)
  const open = e.start <= now && until > now
  const canStart = open && !w?.live && used < allowed
  const resumes = w?.live ? resumesLeft(e, w.live) : 0
  const paper = paperOf(e, w)
  const item = gradeItems(c).find((i) => i.id === e.id)
  const final = item ? finalMark(c, item, sid) : null
  const begin = () => {
    if (e.code && code.trim().toUpperCase() !== e.code) {
      setWrong(true)
      updateClass(c.id, (x) => logEvent(x.exams.find((y) => y.id === e.id), sid, 'code'))
      return
    }
    start()
  }
  const show = tried(w) && (e.results || e.instant)
  /* answers stay hidden while another attempt is still possible */
  const reveal = tried(w) && (e.results || (e.instant && !canStart && !w?.live))
  const r = examResult(e, sid)

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <button type="button" onClick={back} className={`inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4 ${ring}`}><ArrowLeft size={15} aria-hidden /> All assessments</button>
      <Box>
        <div><h2 className="font-display text-xl font-semibold tracking-tight">{e.title}</h2><p className="text-sm text-night/55">{c.subject}, {e.kind === 'Quiz' ? 'quiz' : 'formal examination'}</p></div>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[['Starts', niceWhen(e.start)], ['Ends', niceWhen(until)], ['Duration', `${e.duration} minutes`], ['Questions', countOf(e)], ['Total marks', examMax(e)], ['Attempts used', `${used} of ${allowed}`]].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-night/4 p-3"><dt className="text-xs text-night/50">{k}</dt><dd className="text-sm font-semibold">{v}</dd></div>
          ))}
        </dl>
        {e.instructions && <div><h3 className="text-sm font-semibold">Instructions</h3><p className="mt-1 text-sm whitespace-pre-wrap text-night/75">{e.instructions}</p></div>}
        {(canStart || w?.live) && (
          <ul className="list-disc space-y-1 pl-5 text-sm text-night/65">
            <li>The timer starts when you begin and keeps running if you leave the page.</li>
            <li>Answers save as you go. At zero, or at the end time, the attempt is submitted for you.</li>
            <li>{e.allowResume === false ? 'If you leave, you need your teacher’s permission to return.' : e.maxResumes ? `If you leave, you can resume up to ${e.maxResumes} times.` : 'If you leave, you can resume while time remains.'}</li>
            {e.noBack && <li>You move forward only and cannot return to a question.</li>}
            <li>Leaving the tab is noted in an activity log your teacher can see. These controls are a prototype and do not secure an examination.</li>
          </ul>
        )}
        {w?.live && resumes >= 1 && <div className="flex flex-wrap items-center gap-3"><Button onClick={resume}>Resume attempt</Button>{resumes !== Infinity && <p className="text-sm text-night/55">{resumes} resume{resumes > 1 && 's'} left</p>}</div>}
        {w?.live && resumes < 1 && <p role="status" className="rounded-2xl bg-warning/20 p-3 text-sm">You cannot resume this attempt. Ask your teacher to allow it. Otherwise it is submitted when the time runs out.</p>}
        {canStart && e.code && (
          <label className="block max-w-xs text-sm font-medium">Access code from your teacher
            <input value={code} autoComplete="off" onChange={(x) => { setCode(x.target.value); setWrong(false) }} aria-invalid={wrong} className={`mt-1.5 h-11 w-full rounded-2xl border border-night/12 bg-white px-4 font-mono uppercase ${ring}`} />
            {wrong && <span role="alert" className="mt-1 block text-xs font-medium text-[#a4452b]">That code is not right.</span>}
          </label>
        )}
        {canStart && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-night" checked={ready} onChange={() => setReady(!ready)} />I have read the instructions</label>
            <Button disabled={!ready || (Boolean(e.code) && !code.trim())} className="disabled:pointer-events-none disabled:opacity-35" onClick={begin}>{used ? 'Start another attempt' : 'Start'}</Button>
          </div>
        )}
        {e.start > now && <p className="text-sm font-medium">Opens {niceWhen(e.start)}.</p>}
        {!open && e.start <= now && !tried(w) && !w?.live && <p className="text-sm font-medium">This closed without an attempt from you.</p>}
        {tried(w) && !show && <p className="rounded-2xl bg-night/5 p-3 text-sm">Submitted{w.at && ` on ${niceWhen(w.at)}`}. Your result appears here once your teacher publishes it.</p>}
        {show && <p className="rounded-2xl bg-mint p-4 text-sm"><span className="font-display text-2xl font-semibold tabular-nums">{(r.pending ? r.score : final ?? r.score) ?? '-'} / {examMax(e)}</span><span className="ml-3">{r.pending ? 'so far; written answers are still being marked' : final != null && final !== r.score ? `your score after moderation (marked ${r.score})` : 'your score'}</span></p>}
        {show && w.comment && <p className="text-sm whitespace-pre-wrap"><strong>Teacher’s comment:</strong> {w.comment}</p>}
      </Box>

      {reveal && w.answers && (
        <Box>
          <h3 className="font-display text-base font-semibold">Your answers</h3>
          <ol className="space-y-5 text-sm">
            {paper.map((q, i) => {
              const auto = autoMarked(q)
              const given = w.answers[q.id]
              const right = auto && correct(q, given)
              return (
                <li key={q.id} className="border-t border-night/8 pt-4">
                  <p className="mb-1 flex justify-between gap-2 text-night/55"><span>{i + 1}. {TYPE_NAMES[q.type]}</span><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold text-night ${auto ? (right ? 'bg-success/30' : 'bg-danger/30') : 'bg-night/6'}`}>{auto ? (right ? q.marks : 0) : w.manual?.[q.id] ?? 'not marked'} of {q.marks}</span></p>
                  <QuestionBody q={q} />
                  <p className="mt-2 rounded-2xl bg-night/5 p-3 whitespace-pre-wrap">{!answered(given) ? 'Not answered' : answerText(q, given)}</p>
                  {!right && keyText(q) && <p className="mt-1 whitespace-pre-wrap text-night/65">{auto ? 'Correct answer' : 'Model answer'}: {keyText(q)}</p>}
                  {q.rubric?.length > 0 && w.rubric?.[q.id] && <RubricView rubric={q.rubric} scores={w.rubric[q.id]} />}
                  {w.feedback?.[q.id] && <p className="mt-1 font-medium">Feedback: {w.feedback[q.id]}</p>}
                  {q.explanation && <p className="mt-1 text-night/65">{q.explanation}</p>}
                </li>
              )
            })}
          </ol>
        </Box>
      )}
    </div>
  )
}
