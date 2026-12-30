import { ArrowDown, ArrowUp, Copy, ImagePlus, Library } from 'lucide-react'
import { useState } from 'react'
import { RubricEditor } from '../../../../components/grading/Rubric'
import { Card, ring } from '../../../../components/portal/ui'
import { KINDS, TYPE_NAMES, newQuestion, questionProblem, shrink, singleChoice } from '../../../../assessments/model'
import { field, link, note } from '../kit'
import { Area, Label, Remove } from '../content/parts'

const icon = `grid size-9 place-items-center rounded-full text-night/55 hover:bg-night/6 disabled:opacity-25 ${ring}`

/* also the editor of the question repository: pass `bare` and the list of types there */
export default function QuestionEditor({ q, n, count, kind, change, move, duplicate, remove, toBank, inBank, bare = false, rubrics = false, types: allowed }) {
  const [error, setError] = useState('')
  const [extra, setExtra] = useState(Boolean(q.details || q.explanation))
  const types = allowed ?? KINDS[kind].types
  const problem = questionProblem(q)
  const choice = singleChoice(q) || q.type === 'multi'
  const right = (i) => (q.type === 'multi' ? q.answer.includes(i) : q.answer === i)
  const mark = (i) => change({ answer: q.type === 'multi' ? (right(i) ? q.answer.filter((x) => x !== i) : [...q.answer, i]) : i })
  const pair = (i, patch) => change({ pairs: q.pairs.map((p, k) => (k === i ? { ...p, ...patch } : p)) })
  const picture = async (file) => {
    if (!file) return
    setError('')
    try { change({ image: await shrink(file) }) } catch { setError('That file is not a picture this browser can read.') }
  }

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {!bare && <span className="font-display text-sm font-semibold">Question {n}</span>}
        {types.length > 1
          ? <select aria-label="Question type" value={q.type} onChange={(e) => { const f = newQuestion(e.target.value); change({ type: f.type, options: f.options, answer: f.answer, pairs: f.pairs, tolerance: f.tolerance, language: f.language, starter: f.starter }) }} className={`${field} !mt-0 !h-9 !w-auto`}>{[...new Set([...types, q.type])].map((t) => <option key={t} value={t}>{TYPE_NAMES[t]}</option>)}</select>
          : <span className={note}>{TYPE_NAMES[q.type]}</span>}
        <label className="flex items-center gap-2 text-sm">Marks <input type="number" min={1} value={q.marks} onChange={(e) => change({ marks: +e.target.value })} className={`${field} !mt-0 !h-9 !w-20`} /></label>
        {!bare && <span className="ml-auto flex">
          <button type="button" aria-label="Move question up" disabled={n === 1} onClick={() => move(-1)} className={icon}><ArrowUp size={15} /></button>
          <button type="button" aria-label="Move question down" disabled={n === count} onClick={() => move(1)} className={icon}><ArrowDown size={15} /></button>
          <button type="button" aria-label="Duplicate question" title="Duplicate question" onClick={duplicate} className={icon}><Copy size={15} /></button>
          <Remove label="Remove question" disabled={count === 1} onClick={remove} />
        </span>}
      </div>
      <Area rows={2} aria-label={`Question ${n} text`} placeholder={q.type === 'blank' ? 'Type the sentence, with ____ where the blank goes' : 'Type the question'} value={q.text} onChange={(e) => change({ text: e.target.value })} />

      {q.image && <div><img src={q.image} alt="" className="max-h-48 rounded-2xl border border-night/8" /><button type="button" className={`mt-1 ${link}`} onClick={() => change({ image: '' })}>Remove picture</button></div>}

      {choice && (
        <fieldset className="space-y-2">
          <legend className="mb-1 text-xs text-night/50">{q.type === 'multi' ? 'Type each option and tick every correct one' : 'Type each option and select the correct one'}</legend>
          {q.options.map((o, i) => (
            <div key={i} className={`flex items-center gap-2 rounded-2xl p-1 ${right(i) ? 'bg-success/20' : ''}`}>
              <input type={q.type === 'multi' ? 'checkbox' : 'radio'} name={`key-${q.id}`} aria-label={`Option ${'ABCD'[i]} is correct`} checked={right(i)} onChange={() => mark(i)} className="ml-2 size-4 shrink-0 accent-night" />
              <input aria-label={`Option ${'ABCD'[i]}`} placeholder={`Option ${'ABCD'[i]}`} readOnly={q.type === 'tf'} value={o} onChange={(e) => change({ options: q.options.map((x, k) => (k === i ? e.target.value : x)) })} className={`${field} !mt-0`} />
            </div>
          ))}
        </fieldset>
      )}
      {q.type === 'numerical' && <div className="grid gap-3 sm:grid-cols-2">
        <Label text="Correct answer"><input type="number" step="any" value={q.answer} onChange={(e) => change({ answer: e.target.value })} className={field} /></Label>
        <Label text="Tolerance" hint="How far off still counts. 0 means exact."><input type="number" step="any" min={0} value={q.tolerance ?? 0} onChange={(e) => change({ tolerance: e.target.value })} className={field} /></Label>
      </div>}
      {q.type === 'matching' && <div className="space-y-2">
        {q.pairs.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <input aria-label={`Item ${i + 1}`} placeholder="Item" value={p.left} onChange={(e) => pair(i, { left: e.target.value })} className={`${field} !mt-0`} />
            <input aria-label={`Match ${i + 1}`} placeholder="Matches" value={p.right} onChange={(e) => pair(i, { right: e.target.value })} className={`${field} !mt-0`} />
            <Remove label={`Remove pair ${i + 1}`} disabled={q.pairs.length <= 2} onClick={() => change({ pairs: q.pairs.filter((_, k) => k !== i) })} />
          </div>
        ))}
        <button type="button" className={link} onClick={() => change({ pairs: [...q.pairs, { left: '', right: '' }] })}>Add pair</button>
      </div>}
      {q.type === 'code' && <div className="space-y-3">
        <Label text="Language"><select value={q.language ?? 'Python'} onChange={(e) => change({ language: e.target.value })} className={`${field} sm:!w-56`}>{['Python', 'Java', 'C', 'C++', 'JavaScript', 'SQL'].map((l) => <option key={l}>{l}</option>)}</select></Label>
        <Label text="Starter code (optional)"><Area rows={4} spellCheck={false} value={q.starter ?? ''} onChange={(e) => change({ starter: e.target.value })} className="font-mono" /></Label>
        <Label text="Model solution" hint="For you while marking, and for students once results are out."><Area rows={6} spellCheck={false} value={q.answer ?? ''} onChange={(e) => change({ answer: e.target.value })} className="font-mono" /></Label>
      </div>}
      {q.type === 'blank' && <Label text="Accepted answers" hint="Separate alternatives with |. Capital letters do not matter."><input value={q.answer} onChange={(e) => change({ answer: e.target.value })} className={field} /></Label>}
      {(q.type === 'short' || q.type === 'long' || q.type === 'written') && <Label text="Model answer" hint="For you while marking, and for students once results are out."><Area rows={q.type === 'short' ? 2 : 4} value={q.answer ?? ''} onChange={(e) => change({ answer: e.target.value })} /></Label>}

      {rubrics && ['short', 'long', 'written', 'code'].includes(q.type) && (
        <details open={q.rubric?.length > 0}>
          <summary className="cursor-pointer text-sm font-medium">Marking rubric (optional)</summary>
          <div className="mt-2"><RubricEditor rubric={q.rubric ?? []} max={q.marks} onChange={(rubric) => change({ rubric })} /></div>
        </details>
      )}

      {extra && (
        <>
          <Label text="Description or extra context (optional)"><Area rows={2} value={q.details ?? ''} onChange={(e) => change({ details: e.target.value })} /></Label>
          <Label text="Explanation (optional)" hint="Shown to students with their results."><Area rows={2} value={q.explanation ?? ''} onChange={(e) => change({ explanation: e.target.value })} /></Label>
        </>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-night/8 pt-3">
        <label className={`inline-flex cursor-pointer items-center gap-1.5 has-focus-visible:outline-2 ${link}`}><ImagePlus size={14} aria-hidden /> {q.image ? 'Change picture' : 'Add picture'}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { picture(e.target.files[0]); e.target.value = '' }} /></label>
        {!extra && <button type="button" className={link} onClick={() => setExtra(true)}>Add description or explanation</button>}
        {bare ? null : inBank ? <span className={note}>In your question bank</span> : <button type="button" disabled={Boolean(problem)} className={`inline-flex items-center gap-1.5 disabled:opacity-35 ${link}`} onClick={toBank}><Library size={14} aria-hidden /> Save to question bank</button>}
        {(problem || error) && <p role="status" className="ml-auto text-xs font-medium text-[#a4452b]">{error || `This question ${problem}`}</p>}
      </div>
    </Card>
  )
}
