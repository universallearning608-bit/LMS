/* A class's quizzes and examinations: create, track by status, reuse, and open results. */
import { ArrowRight, ClipboardPen, Copy, Eye, FileCheck2, ListChecks } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, Tabs, ring } from '../../../../components/portal/ui'
import { KINDS, codeFor, countOf, newAssessment, newRun, overdue, settle, stamp, tried, uid } from '../../../../assessments/model'
import Player from '../../../../assessments/Player'
import { Chip, Empty, Stats, field, link, note } from '../../components/kit'
import Panel from '../../components/content/Panel'
import Builder from '../../components/assess/Builder'
import { draftKey } from '../../components/assess/draft'
import Results from '../../components/assess/Results'
import { classOption, classTitle } from '../../lib/classes'
import { active, average, examMax, examResult, examStatus, niceWhen } from '../../lib/grades'
import { confirm } from '../../services/notify'
import { updateClass, useData } from '../../services/teacherApi'

const tone = { Draft: 'plain', Scheduled: 'warn', Ongoing: 'good', Completed: 'warn', Closed: 'plain' }
const readDraft = (id) => { try { return JSON.parse(localStorage.getItem(draftKey(id))) } catch { return null } }
const copyOf = (e) => ({ ...structuredClone(e), id: uid(), title: `${e.title} (copy)`, published: false, publishAt: '', results: false, work: {}, events: {}, extra: {}, until: {} })

export default function Exams({ cls }) {
  const { classes } = useData()
  const [openId, setOpenId] = useState(() => new URLSearchParams(window.location.search).get('item'))
  const [editing, setEditing] = useState(null)
  const [preview, setPreview] = useState(null)
  const [filter, setFilter] = useState('All')
  const [panel, setPanel] = useState(null) // 'reuse' | {copy: exam}
  const [draft, setDraft] = useState(() => readDraft(cls.id))
  const students = active(cls)
  const late = cls.exams.some((e) => overdue(e).length)

  useEffect(() => { if (late) updateClass(cls.id, settle) }, [late, cls.id])

  const leave = () => { setEditing(null); setDraft(readDraft(cls.id)); window.scrollTo(0, 0) }
  const save = (v) => {
    updateClass(cls.id, (c) => {
      const old = c.exams.find((e) => e.id === v.id)
      /* what students have done is never overwritten by editing the settings */
      if (old) Object.assign(old, v, { work: old.work, events: old.events ?? {}, extra: old.extra ?? {}, until: old.until ?? {} })
      else c.exams.push({ ...v, id: uid(), work: {} })
    }, `${v.published ? (v.publishAt ? 'Scheduled' : 'Published') : 'Saved draft'}: ${v.title}`)
    setFilter('All')
    leave()
  }
  const exam = cls.exams.find((e) => e.id === openId)

  if (editing) return <Builder cls={cls} initial={editing} onSave={save} onClose={leave} />
  if (exam) return <Results cls={cls} exam={exam} students={students} back={() => setOpenId(null)} />

  const list = [...cls.exams].sort((a, b) => b.start.localeCompare(a.start))
  const shown = list.filter((e) => filter === 'All' || examStatus(e) === filter)
  const stats = list.map((e) => {
    const rows = students.map((s) => ({ w: e.work[s.id], r: examResult(e, s.id) })).filter((x) => tried(x.w))
    const scores = rows.filter((x) => !x.r.pending).map((x) => (x.r.score / (examMax(e) || 1)) * 100)
    return { id: e.id, tried: rows.length, pending: rows.filter((x) => x.r.pending).length, mean: scores.length ? average(scores) : null }
  })
  const of = (id) => stats.find((s) => s.id === id)
  const held = list.filter((e) => ['Ongoing', 'Completed', 'Closed'].includes(examStatus(e)))
  const share = held.length && students.length ? Math.round((held.reduce((n, e) => n + of(e.id).tried, 0) / (held.length * students.length)) * 100) : null
  const mean = average(stats.map((s) => s.mean))
  const others = classes.filter((c) => c.id !== cls.id && c.status !== 'archived')

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(KINDS).map(([key, k]) => {
          const Icon = key === 'Quiz' ? ListChecks : FileCheck2
          return (
            <button key={key} type="button" onClick={() => setEditing(newAssessment(key))} className={`flex items-center gap-4 rounded-3xl border border-night/8 bg-white p-5 text-left transition-colors hover:border-night/40 ${ring}`}>
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-night text-mint"><Icon size={21} aria-hidden /></span>
              <span className="mr-auto"><span className="block font-display text-base font-semibold">Create a {key === 'Quiz' ? 'quiz' : 'formal examination'}</span><span className={note}>{k.blurb}</span></span>
              <ArrowRight size={17} aria-hidden />
            </button>
          )
        })}
      </div>
      <p className="flex flex-wrap gap-x-5 gap-y-1">
        <button type="button" className={link} aria-expanded={panel === 'reuse'} onClick={() => setPanel(panel === 'reuse' ? null : 'reuse')}>Reuse a previous assessment</button>
        <a className={link} href="/teacher/questions">Question bank</a>
      </p>

      {draft && (
        <Card className="flex flex-wrap items-center gap-3 !py-3">
          <p className="mr-auto text-sm">You have an unfinished {draft.kind === 'Quiz' ? 'quiz' : 'examination'}: <strong>{draft.title || 'Untitled'}</strong></p>
          <Button onClick={() => setEditing(draft)}>Resume</Button>
          <Button variant="light" onClick={() => { localStorage.removeItem(draftKey(cls.id)); setDraft(null) }}>Discard</Button>
        </Card>
      )}

      {panel === 'reuse' && (
        <Panel title="Reuse a previous assessment" onClose={() => setPanel(null)}>
          <p className={`mb-2 ${note}`}>A copy opens for you to check and give new dates.</p>
          <ul className="max-h-80 divide-y divide-night/8 overflow-y-auto">
            {classes.flatMap((c) => c.exams.map((e) => (
              <li key={c.id + e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span><span className="block font-medium">{e.title}</span><span className={note}>{classTitle(c)}, {countOf(e)} questions, {examMax(e)} marks</span></span>
                <button type="button" className={link} onClick={() => { const fresh = newAssessment(e.kind); setPanel(null); setEditing({ ...copyOf(e), id: undefined, title: e.title, start: fresh.start, end: fresh.end }) }}>Use</button>
              </li>
            )))}
          </ul>
        </Panel>
      )}

      <Stats items={[['Assessments', list.length], ['Participation', share == null ? '-' : `${share}%`], ['Class average', mean == null ? '-' : `${mean}%`], ['Students to evaluate', stats.reduce((n, s) => n + s.pending, 0)]]} />
      <Tabs label="Status" value={filter} onChange={setFilter} options={['All', 'Draft', 'Scheduled', 'Ongoing', 'Completed', 'Closed'].map((s) => [s, `${s} ${s === 'All' ? list.length : list.filter((e) => examStatus(e) === s).length}`])} />

      <ul className="space-y-3">
        {shown.map((e) => {
          const state = examStatus(e)
          const s = of(e.id)
          const attempted = Object.values(e.work).some((w) => tried(w) || w.live)
          const begun = !['Draft', 'Scheduled'].includes(state)
          return (
            <li key={e.id}>
              <Card>
                <div className="flex flex-wrap items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-night/5"><ClipboardPen size={17} aria-hidden /></span>
                  <div className="mr-auto min-w-0 basis-64">
                    <h3 className="font-semibold">{e.title}</h3>
                    <p className={note}>{e.kind === 'Quiz' ? 'Quiz' : 'Examination'}, {countOf(e)} questions, {examMax(e)} marks, {e.duration} minutes{e.code && <>, access code <strong className="font-mono">{e.code}</strong></>}</p>
                    <p className={note}>{niceWhen(e.start)} to {niceWhen(e.end)}{e.published && e.publishAt > stamp() && `, appears ${niceWhen(e.publishAt)}`}</p>
                    {begun && <p className="mt-1 text-sm">{s.tried} of {students.length} attempted{s.mean != null && `, average ${s.mean}%`}{s.pending > 0 && `, ${s.pending} to evaluate`}</p>}
                  </div>
                  <Chip tone={tone[state]}>{state === 'Closed' ? 'Closed, results out' : state === 'Completed' ? 'Completed, results not out' : state}</Chip>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-night/8 pt-3">
                  {begun && <button type="button" className={link} onClick={() => { setOpenId(e.id); window.scrollTo(0, 0) }}>{s.pending ? 'Evaluate answers' : 'Results and attempts'}</button>}
                  <button type="button" className={`inline-flex items-center gap-1.5 ${link}`} onClick={() => setPreview({ exam: e, run: newRun(e) })}><Eye size={14} aria-hidden /> Preview</button>
                  {['Draft', 'Scheduled', 'Ongoing'].includes(state) && <button type="button" className={link} onClick={() => setEditing(e)}>{attempted ? 'Edit schedule' : 'Edit'}</button>}
                  {state === 'Ongoing' && <button type="button" className={link} onClick={async () => await confirm(`Close “${e.title}” now?`, 'Attempts in progress are submitted as they are.', 'Close now') && updateClass(cls.id, (c) => { const x = c.exams.find((y) => y.id === e.id); x.end = stamp(); for (const w of Object.values(x.work)) if (w.live) w.live.ends = Date.now() }, `Closed ${e.title}`)}>Close now</button>}
                  <button type="button" className={`inline-flex items-center gap-1.5 ${link}`} onClick={() => updateClass(cls.id, (c) => { c.exams.push(copyOf(e)) }, `Duplicated ${e.title}`)}><Copy size={14} aria-hidden /> Duplicate</button>
                  {e.code && state !== 'Closed' && <button type="button" className={link} onClick={() => updateClass(cls.id, (c) => { c.exams.find((x) => x.id === e.id).code = codeFor() }, `New access code for ${e.title}`)}>Regenerate code</button>}
                  {others.length > 0 && <button type="button" className={link} onClick={() => setPanel({ copy: e })}>Copy to class</button>}
                  <button type="button" className={link} onClick={async () => await confirm(`Delete “${e.title}” and its results?`) && updateClass(cls.id, (c) => { c.exams = c.exams.filter((x) => x.id !== e.id) }, `Deleted ${e.title}`)}>Delete</button>
                </div>
                {panel?.copy?.id === e.id && <CopyTo exam={e} classes={others} onClose={() => setPanel(null)} />}
              </Card>
            </li>
          )
        })}
      </ul>
      {!shown.length && <Empty>{list.length ? `No ${filter.toLowerCase()} assessments.` : 'No assessments yet. Create a quiz or an examination above.'}</Empty>}
      {preview && <Player exam={preview.exam} initial={preview.run} preview onSubmit={() => setPreview(null)} onExit={() => setPreview(null)} />}
    </div>
  )
}

function CopyTo({ exam, classes, onClose }) {
  const [to, setTo] = useState(classes[0].id)
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-night/4 p-3">
      <span className="text-sm">Copy as a draft to</span>
      <select aria-label="Class" value={to} onChange={(e) => setTo(e.target.value)} className={`${field} !mt-0 !w-auto max-w-full`}>{classes.map(classOption).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      <Button onClick={() => { updateClass(to, (c) => { c.exams.push({ ...copyOf(exam), title: exam.title }) }, `Copied ${exam.title} as a draft`); onClose() }}>Copy</Button>
      <Button variant="light" onClick={onClose}>Cancel</Button>
    </div>
  )
}
