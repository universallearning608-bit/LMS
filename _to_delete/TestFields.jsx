import { ArrowDown, ArrowUp } from 'lucide-react'
import { Card } from '../../../../components/portal/ui'
import { QUESTION_TYPES, blankQuestion, testMax } from '../../../../content/model'
import { useData, uid } from '../../services/teacherApi'
import { field, link, note } from '../kit'
import { Add, Area, Label, Remove } from './parts'

export default function TestFields({ cls, item, set }) {
  const { bank } = useData()
  const list = item.questions
  const save = (questions) => set({ questions })
  const change = (id, patch) => save(list.map((q) => (q.id === id ? { ...q, ...patch } : q)))
  const move = (i, by) => { const next = [...list]; const [q] = next.splice(i, 1); next.splice(i + by, 0, q); save(next) }
  const fromBank = bank.filter((b) => b.subject === cls.subject && !list.some((q) => q.text === b.text))
  const pull = (b) => save([...list, { ...blankQuestion(b.type === 'written' ? 'long' : b.type), id: uid(), text: b.text, options: [...b.options], answer: b.answer ?? '', marks: b.marks }])

  return (
    <div className="space-y-3">
      <Card className="space-y-4">
        <Label text="Instructions for students (optional)"><Area rows={2} value={item.instructions} onChange={(e) => set({ instructions: e.target.value })} /></Label>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Label text="Suggested time, minutes"><input type="number" min={1} max={300} value={item.duration} onChange={(e) => set({ duration: +e.target.value })} className={`${field} !w-36`} /></Label>
          <p className={note}>{list.length} questions, {testMax(item)} marks</p>
        </div>
      </Card>
      {list.map((q, i) => (
        <Card key={q.id} className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-semibold">Question {i + 1}</span>
            <select aria-label="Question type" value={q.type} onChange={(e) => { const fresh = blankQuestion(e.target.value); change(q.id, { type: fresh.type, options: fresh.options, answer: fresh.answer }) }} className={`${field} !mt-0 !h-9 !w-auto`}>
              {Object.entries(QUESTION_TYPES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm">Marks <input type="number" min={1} value={q.marks} onChange={(e) => change(q.id, { marks: +e.target.value })} className={`${field} !mt-0 !h-9 !w-20`} /></label>
            <span className="ml-auto flex">
              <button type="button" aria-label="Move question up" disabled={i === 0} onClick={() => move(i, -1)} className="grid size-9 place-items-center rounded-full text-night/55 hover:bg-night/6 disabled:opacity-25"><ArrowUp size={15} /></button>
              <button type="button" aria-label="Move question down" disabled={i === list.length - 1} onClick={() => move(i, 1)} className="grid size-9 place-items-center rounded-full text-night/55 hover:bg-night/6 disabled:opacity-25"><ArrowDown size={15} /></button>
              <Remove label="Remove question" disabled={list.length === 1} onClick={() => save(list.filter((x) => x.id !== q.id))} />
            </span>
          </div>
          <Area rows={2} aria-label={`Question ${i + 1} text`} placeholder={q.type === 'blank' ? 'Use ____ where the blank goes' : 'Type the question'} value={q.text} onChange={(e) => change(q.id, { text: e.target.value })} />
          {(q.type === 'mcq' || q.type === 'tf') && (
            <fieldset className="space-y-2">
              <legend className="mb-1 text-xs text-night/50">Select the correct answer</legend>
              {q.options.map((o, n) => (
                <div key={n} className="flex items-center gap-2">
                  <input type="radio" name={`key-${q.id}`} aria-label={`Option ${n + 1} is correct`} checked={q.answer === n} onChange={() => change(q.id, { answer: n })} className="size-4 accent-night" />
                  <input aria-label={`Option ${n + 1}`} placeholder={`Option ${n + 1}`} readOnly={q.type === 'tf'} value={o} onChange={(e) => change(q.id, { options: q.options.map((x, k) => (k === n ? e.target.value : x)) })} className={`${field} !mt-0`} />
                  {q.type === 'mcq' && <Remove label={`Remove option ${n + 1}`} disabled={q.options.length <= 2} onClick={() => change(q.id, { options: q.options.filter((_, k) => k !== n), answer: q.answer === n ? 0 : q.answer > n ? q.answer - 1 : q.answer })} />}
                </div>
              ))}
              {q.type === 'mcq' && q.options.length < 6 && <button type="button" className={link} onClick={() => change(q.id, { options: [...q.options, ''] })}>Add option</button>}
            </fieldset>
          )}
          {q.type === 'blank' && <Label text="Accepted answers" hint="Separate alternatives with |. Capital letters do not matter."><input value={q.answer} onChange={(e) => change(q.id, { answer: e.target.value })} className={field} /></Label>}
          {(q.type === 'short' || q.type === 'long' || q.type === 'code') && <Label text={q.type === 'code' ? 'Model solution' : 'Model answer'} hint="Students see it after submitting. You mark these answers from Engagement."><Area rows={q.type === 'short' ? 2 : 4} value={q.answer} onChange={(e) => change(q.id, { answer: e.target.value })} className={q.type === 'code' ? 'font-mono' : ''} /></Label>}
          <Label text="Explanation (optional)"><Area rows={2} value={q.explanation} onChange={(e) => change(q.id, { explanation: e.target.value })} /></Label>
        </Card>
      ))}
      <div className="flex flex-wrap gap-2">
        {Object.entries(QUESTION_TYPES).map(([v, t]) => <Add key={v} onClick={() => save([...list, blankQuestion(v)])}>{t}</Add>)}
      </div>
      {fromBank.length > 0 && (
        <details className="rounded-3xl border border-night/8 bg-white px-5 py-4">
          <summary className="cursor-pointer text-sm font-semibold">Add from your question bank ({fromBank.length})</summary>
          <ul className="mt-2 divide-y divide-night/8">{fromBank.map((b) => <li key={b.id} className="flex items-center justify-between gap-3 py-2 text-sm"><span>{b.text}</span><button type="button" className={link} onClick={() => pull(b)}>Add</button></li>)}</ul>
        </details>
      )}
    </div>
  )
}
