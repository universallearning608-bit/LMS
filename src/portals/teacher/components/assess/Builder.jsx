/* Create or edit in four steps: details, questions, schedule, review. A new one is kept as a draft while you type. */
import { ArrowLeft, ArrowRight, Check, Eye, Library, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, ring } from '../../../../components/portal/ui'
import { KINDS, TYPE_NAMES, codeFor, countOf, firstProblem, keyText, maxOf, newQuestion, newRun, poolsOf, stepProblem, tried, uid } from '../../../../assessments/model'
import Player, { QuestionBody } from '../../../../assessments/Player'
import { niceWhen, nowLocal } from '../../lib/grades'
import { useData } from '../../services/teacherApi'
import { field, link, note } from '../kit'
import { Area, Label } from '../content/parts'
import { fromExam } from '../../../../contentbank/model'
import { saveQuestion } from '../../services/contentBank'
import BankPicker from './BankPicker'
import { draftKey } from './draft'
import QuestionEditor from './QuestionEditor'

const STEPS = ['Details', 'Questions', 'Schedule and rules', 'Review and publish']

export default function Builder({ cls, initial, onSave, onClose }) {
  const { bank } = useData()
  const [e, setE] = useState(initial)
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState(initial.id ? (!initial.published ? 'draft' : initial.publishAt > nowLocal() ? 'later' : 'now') : 'now')
  const [picking, setPicking] = useState(false)
  const [preview, setPreview] = useState(null)
  const [dirty, setDirty] = useState(false)
  const locked = Object.values(initial.work ?? {}).some((w) => tried(w) || w.live)
  const set = (patch) => { setDirty(true); setE((x) => ({ ...x, ...patch })) }
  const questions = (list) => set({ questions: list })
  const change = (id, patch) => { setDirty(true); setE((x) => ({ ...x, questions: x.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) })) }
  const sum = maxOf(e)
  const pools = poolsOf(e)
  const kind = KINDS[e.kind]

  useEffect(() => { window.scrollTo(0, 0) }, [step])
  useEffect(() => {
    if (initial.id || !dirty) return
    try { localStorage.setItem(draftKey(cls.id), JSON.stringify(e)) } catch { /* too large to keep: saving still works */ }
  }, [e, dirty, cls.id, initial.id])

  const inBank = (q) => bank.some((b) => (b.id === q.source || (b.text === q.text && b.subject === cls.subject)) && !b.archivedAt)
  const toBank = (q) => saveQuestion(fromExam(q, { subject: cls.subject, topic: e.title || 'General' }))
  const late = mode === 'later' && (!e.publishAt || e.publishAt <= nowLocal() || e.publishAt > e.start)
  const blocked = mode === 'draft' ? (e.title.trim() ? '' : 'Add a title.') : firstProblem(e) || (e.end <= nowLocal() && !locked ? 'The end time is already past.' : late ? 'Choose a publish time between now and the start.' : '')
  const stuck = step === 3 ? blocked : locked && step === 1 ? '' : stepProblem(e, step)
  const finish = () => {
    if (blocked) return
    try { if (!initial.id) localStorage.removeItem(draftKey(cls.id)) } catch { /* nothing to clear */ }
    onSave({ ...e, title: e.title.trim(), published: mode !== 'draft', publishAt: mode === 'later' ? e.publishAt : '' })
  }
  const pill = 'cursor-pointer rounded-2xl border border-night/12 px-4 py-3 text-sm has-checked:border-night has-checked:bg-night has-checked:text-ink has-focus-visible:outline-2'
  const toggle = (key, title, hint) => (
    <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-night" checked={Boolean(e[key])} onChange={(x) => set({ [key]: x.target.checked })} /><span><span className="block font-medium">{title}</span><span className={note}>{hint}</span></span></label>
  )

  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onClose} className={`inline-flex items-center gap-1.5 ${link}`}><ArrowLeft size={15} aria-hidden /> Back to assessments</button>
        {!initial.id && dirty && <p role="status" className={note}>Draft saved automatically</p>}
      </div>
      <h2 className="font-display text-xl font-semibold tracking-tight">{initial.id ? 'Edit' : 'New'} {kind.label.toLowerCase()}</h2>

      <ol aria-label="Steps" className="grid gap-2 sm:grid-cols-4">
        {STEPS.map((name, i) => {
          const ok = i < step && !stepProblem(e, i)
          return (
            <li key={name}>
              <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)} className={`flex w-full items-center gap-2 rounded-2xl border border-night/10 bg-white px-3 py-2.5 text-left text-sm font-medium aria-[current]:border-night aria-[current]:bg-night aria-[current]:text-ink ${ring}`}>
                <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs ${i === step ? 'bg-mint text-night' : ok ? 'bg-success/40' : 'bg-night/8'}`}>{ok ? <Check size={13} aria-hidden /> : i + 1}</span>{name}
              </button>
            </li>
          )
        })}
      </ol>

      {step === 0 && (
        <Card className="space-y-4">
          <Label text="Title"><input value={e.title} placeholder={e.kind === 'Quiz' ? 'Stacks and queues quiz' : 'Mid-semester examination'} onChange={(x) => set({ title: x.target.value })} className={field} /></Label>
          <Label text="Instructions for students" hint="Shown before they start."><Area rows={4} value={e.instructions} placeholder={e.kind === 'Quiz' ? 'Choose one answer for each question.' : 'Answer all questions. Write in your own words.'} onChange={(x) => set({ instructions: x.target.value })} /></Label>
          <Label text="Total marks" hint="The marks of your questions must add up to this."><input type="number" min={1} value={e.total} onChange={(x) => set({ total: +x.target.value })} className={`${field} !w-36`} /></Label>
        </Card>
      )}

      {step === 1 && (locked ? <Card><p className="text-sm">Students have already attempted this, so its questions cannot change. Duplicate it to make a new version.</p></Card> : (
        <>
          <Card className="flex flex-wrap items-center justify-between gap-3 !py-3">
            <p className="text-sm"><strong>{countOf(e)}</strong> questions per student{pools.length > 0 && ` (from ${e.questions.length})`}, <strong>{sum}</strong> of {e.total} marks</p>
            <div className="flex flex-wrap gap-2">
              {sum !== e.total && sum > 0 && <Button variant="light" onClick={() => set({ total: sum })}>Set total to {sum}</Button>}
              <Button variant="light" aria-expanded={picking} onClick={() => setPicking(!picking)}><Library size={15} aria-hidden /> Question bank</Button>
            </div>
          </Card>
          {picking && <BankPicker cls={cls} kind={e.kind} have={e.questions} onClose={() => setPicking(false)}
            onAdd={(list) => { questions([...e.questions.filter((q) => q.text.trim()), ...list]); setPicking(false) }}
            onPool={(list, name, draw) => {
              const id = uid()
              set({ pools: [...pools, { id, name, draw }], questions: [...e.questions.filter((q) => q.text.trim()), ...list.map((q) => ({ ...q, pool: id, marks: list[0].marks }))] })
              setPicking(false)
            }} />}
          {pools.length > 0 && (
            <Card className="space-y-3">
              <div><h3 className="font-display text-base font-semibold">Random question pools</h3><p className={note}>Each student gets a random few from every pool. Questions outside a pool go to everyone.</p></div>
              {pools.map((p) => {
                const inPool = e.questions.filter((q) => q.pool === p.id)
                return (
                  <div key={p.id} className="flex flex-wrap items-center gap-3 text-sm">
                    <input aria-label="Pool name" value={p.name} onChange={(x) => set({ pools: e.pools.map((y) => (y.id === p.id ? { ...y, name: x.target.value } : y)) })} className={`${field} !mt-0 !w-56`} />
                    <label className="flex items-center gap-2">Draw <input type="number" min={1} max={inPool.length} value={p.draw} onChange={(x) => set({ pools: e.pools.map((y) => (y.id === p.id ? { ...y, draw: +x.target.value } : y)) })} className={`${field} !mt-0 !w-20`} /> of {inPool.length}, {inPool[0].marks} marks each</label>
                    <button type="button" className={link} onClick={() => set({ pools: e.pools.filter((y) => y.id !== p.id), questions: e.questions.map((q) => (q.pool === p.id ? { ...q, pool: undefined } : q)) })}>Give all to everyone</button>
                    <button type="button" className={link} onClick={() => set({ pools: e.pools.filter((y) => y.id !== p.id), questions: e.questions.filter((q) => q.pool !== p.id) })}>Remove pool</button>
                  </div>
                )
              })}
            </Card>
          )}
          {e.questions.map((q, i) => (
            <QuestionEditor key={q.id} q={q} n={i + 1} count={e.questions.length} kind={e.kind} rubrics change={(patch) => change(q.id, patch)}
              move={(by) => { const next = [...e.questions]; const [m] = next.splice(i, 1); next.splice(i + by, 0, m); questions(next) }}
              duplicate={() => questions([...e.questions.slice(0, i + 1), { ...structuredClone(q), id: uid() }, ...e.questions.slice(i + 1)])}
              remove={() => questions(e.questions.filter((x) => x.id !== q.id))} inBank={inBank(q)} toBank={() => toBank(q)} />
          ))}
          <div className="flex flex-wrap gap-2">
            {kind.types.map((t) => <button key={t} type="button" onClick={() => questions([...e.questions, newQuestion(t)])} className={`inline-flex items-center gap-1.5 rounded-full border border-dashed border-night/25 px-4 py-2 text-sm font-medium hover:border-night/50 ${ring}`}><Plus size={14} aria-hidden /> {kind.types.length > 1 ? TYPE_NAMES[t] : 'Add question'}</button>)}
          </div>
        </>
      ))}

      {step === 2 && (
        <>
          <Card className="grid gap-4 sm:grid-cols-2">
            <Label text="Starts"><input type="datetime-local" value={e.start} onChange={(x) => set({ start: x.target.value })} className={field} /></Label>
            <Label text="Ends"><input type="datetime-local" value={e.end} onChange={(x) => set({ end: x.target.value })} className={field} /></Label>
            <Label text="Duration, minutes" hint="The timer for each attempt. It never runs past the end time."><input type="number" min={1} max={300} value={e.duration} onChange={(x) => set({ duration: +x.target.value })} className={field} /></Label>
            <Label text="Attempts allowed" hint={e.kind === 'Quiz' ? 'The best attempt counts.' : 'The latest attempt counts.'}><select value={e.attempts} onChange={(x) => set({ attempts: +x.target.value })} className={field}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></Label>
          </Card>
          <Card className="space-y-4">
            {toggle('shuffle', 'Randomise question order', 'Each student gets the questions in a different order.')}
            {toggle('shuffleOptions', 'Randomise answer options', 'The choices of multiple-choice questions are shuffled.')}
            {toggle('instant', 'Show the score straight after submitting', 'Written answers still wait for your marking. Otherwise students see nothing until you publish results.')}
          </Card>
          <Card className="space-y-4">
            <div><h3 className="font-display text-base font-semibold">Interruptions and navigation</h3><p className={note}>Prototype controls: they are applied in the browser and do not secure an examination.</p></div>
            <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-night" checked={e.allowResume !== false} onChange={(x) => set({ allowResume: x.target.checked })} /><span><span className="block font-medium">Allow students to resume after leaving</span><span className={note}>When off, only you can let a student back in.</span></span></label>
            {e.allowResume !== false && <Label text="Resumes allowed per attempt" hint="0 means no limit."><input type="number" min={0} max={20} value={e.maxResumes ?? 0} onChange={(x) => set({ maxResumes: +x.target.value })} className={`${field} !w-28`} /></Label>}
            {toggle('noBack', 'No going back', 'Students move forward one question at a time.')}
          </Card>
          <Card className="space-y-3">
            <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-night" checked={Boolean(e.code)} onChange={(x) => set({ code: x.target.checked ? codeFor() : '' })} /><span><span className="block font-medium">Require an access code</span><span className={note}>Share it in the examination hall. Students enter it before they start. Prototype only: the code is checked in the browser.</span></span></label>
            {e.code && <p className="flex flex-wrap items-center gap-4 text-sm">Code <strong className="font-mono text-2xl tracking-widest">{e.code}</strong><button type="button" className={link} onClick={() => set({ code: codeFor() })}>Regenerate</button></p>}
          </Card>
        </>
      )}

      {step === 3 && (
        <>
          <Card className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h3 className="font-display text-lg font-semibold">{e.title || 'Untitled'}</h3><p className={note}>{niceWhen(e.start)} to {niceWhen(e.end)}, {e.duration} minutes, {countOf(e)} questions, {e.total} marks{e.code && `, access code ${e.code}`}, {e.attempts} attempt{e.attempts > 1 && 's'}</p></div>
              <Button variant="light" disabled={!e.questions.length || e.questions.some((q) => !q.text.trim())} onClick={() => setPreview(newRun(e))}><Eye size={15} aria-hidden /> Preview as a student</Button>
            </div>
            {e.instructions && <p className="text-sm whitespace-pre-wrap">{e.instructions}</p>}
          </Card>
          <details className="rounded-3xl border border-night/8 bg-white px-5 py-4" open>
            <summary className="cursor-pointer text-sm font-semibold">All questions and answer key</summary>
            <ol className="mt-3 space-y-5 text-sm">
              {e.questions.map((q, i) => (
                <li key={q.id} className="border-t border-night/8 pt-4">
                  <p className={`mb-1 ${note}`}>{i + 1}. {TYPE_NAMES[q.type]}, {q.marks} marks{q.pool && `, from pool “${pools.find((p) => p.id === q.pool)?.name}”`}</p>
                  <QuestionBody q={q} />
                  {q.options.length > 0 && <ul className="mt-2 grid gap-1 sm:grid-cols-2">{q.options.map((o, k) => { const right = Array.isArray(q.answer) ? q.answer.includes(k) : k === q.answer; return <li key={k} className={`rounded-xl px-3 py-1.5 ${right ? 'bg-success/25 font-medium' : 'bg-night/4'}`}>{o || 'Empty'}{right && ' (correct)'}</li> })}</ul>}
                  {!q.options.length && keyText(q) && <p className="mt-2 rounded-xl bg-success/20 px-3 py-2 whitespace-pre-wrap">{keyText(q)}</p>}
                  {q.explanation && <p className={`mt-2 ${note}`}>Explanation: {q.explanation}</p>}
                </li>
              ))}
            </ol>
          </details>
          <Card className="space-y-4">
            <fieldset className="grid gap-2 sm:grid-cols-3">
              <legend className="sr-only">Publication</legend>
              {[['now', 'Publish now', 'Students see it straight away'], ['later', 'Schedule', 'Appears on a date you choose'], ['draft', 'Save as draft', 'Only you can see it']].map(([v, t, hint]) => (
                <label key={v} className={pill}><input type="radio" name="mode" className="sr-only" checked={mode === v} onChange={() => setMode(v)} /><span className="block font-semibold">{t}</span><span className="block text-xs opacity-60">{hint}</span></label>
              ))}
            </fieldset>
            {mode === 'later' && <Label text="Publish on"><input type="datetime-local" value={e.publishAt} onChange={(x) => set({ publishAt: x.target.value })} className={`${field} sm:!w-72`} /></Label>}
          </Card>
        </>
      )}

      <Card className="flex flex-wrap items-center gap-3 !py-3">
        <Button variant="light" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft size={15} aria-hidden /> Back</Button>
        {step < 3 ? <Button disabled={Boolean(stuck)} onClick={() => setStep(step + 1)}>Next: {STEPS[step + 1].toLowerCase()} <ArrowRight size={15} aria-hidden /></Button>
          : <Button disabled={Boolean(blocked)} onClick={finish}>{{ now: 'Publish', later: 'Schedule', draft: 'Save draft' }[mode]}</Button>}
        {stuck && <p role="status" className={note}>{stuck}</p>}
      </Card>

      {preview && <Player exam={e} initial={preview} preview onSubmit={() => setPreview(null)} onExit={() => setPreview(null)} />}
    </div>
  )
}
