/* Rubrics for assignments and written exam answers: build them, mark with them, show the result.
   rubric = [{id, name, max, levels: [{id, name, points, description}]}]. Levels are optional. */
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { uid } from '../../content/model'
import { field, link, note } from '../../portals/teacher/components/kit'
import { update, useData } from '../../portals/teacher/services/teacherApi'
import { toast } from '../../portals/teacher/services/notify'
import { ring } from '../portal/ui'

export const rubricTotal = (rubric) => rubric.reduce((n, r) => n + Number(r.max || 0), 0)
export function rubricProblem(rubric, max) {
  if (!rubric?.length) return ''
  if (rubric.some((r) => !r.name.trim() || !(r.max > 0))) return 'Give every grading criterion a name and marks.'
  if (rubric.some((r) => (r.levels ?? []).some((l) => !l.name.trim() || l.points < 0 || l.points > r.max))) return 'Every performance level needs a name and marks between 0 and the criterion’s marks.'
  const sum = rubricTotal(rubric)
  return sum === max ? '' : `The criteria add up to ${sum}, not ${max}.`
}
const copy = (rubric) => rubric.map((r) => ({ ...r, id: uid(), levels: (r.levels ?? []).map((l) => ({ ...l, id: uid() })) }))
const starterLevels = (max) => [['Excellent', 1], ['Good', 0.75], ['Fair', 0.5], ['Needs work', 0.25]].map(([name, share]) => ({ id: uid(), name, points: Math.round(max * share * 2) / 2, description: '' }))
const trash = `grid size-10 shrink-0 place-items-center rounded-full text-night/55 hover:bg-night/6 ${ring}`

export function RubricEditor({ rubric = [], max, onChange }) {
  const { rubrics = [] } = useData()
  const [name, setName] = useState(null)
  const row = (id, patch) => onChange(rubric.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const level = (r, id, patch) => row(r.id, { levels: r.levels.map((l) => (l.id === id ? { ...l, ...patch } : l)) })
  const save = () => {
    update((s) => { s.rubrics = [{ id: uid(), name: name.trim(), criteria: copy(rubric) }, ...(s.rubrics ?? [])] })
    toast(`Saved “${name.trim()}” for reuse`)
    setName(null)
  }
  return (
    <div className="space-y-3">
      {rubrics.length > 0 && (
        <select aria-label="Use a saved rubric" value="" onChange={(e) => onChange(copy(rubrics.find((r) => r.id === e.target.value).criteria))} className={`${field} !mt-0 !w-auto max-w-full`}>
          <option value="">Use a saved rubric</option>
          {rubrics.map((r) => <option key={r.id} value={r.id}>{r.name} ({rubricTotal(r.criteria)} marks)</option>)}
        </select>
      )}
      {rubric.map((r, i) => (
        <div key={r.id} className="space-y-2 rounded-2xl border border-night/10 p-3">
          <div className="flex gap-2">
            <input aria-label={`Criterion ${i + 1}`} placeholder="Criterion, such as Analysis" value={r.name} onChange={(e) => row(r.id, { name: e.target.value })} className={`${field} !mt-0`} />
            <input aria-label={`Criterion ${i + 1} marks`} type="number" min={1} value={r.max} onChange={(e) => row(r.id, { max: Number(e.target.value) })} className={`${field} !mt-0 !w-24`} />
            <button type="button" aria-label={`Remove criterion ${i + 1}`} onClick={() => onChange(rubric.filter((x) => x.id !== r.id))} className={trash}><Trash2 size={16} aria-hidden /></button>
          </div>
          {(r.levels ?? []).map((l, k) => (
            <div key={l.id} className="flex flex-wrap gap-2 pl-3">
              <input aria-label={`Criterion ${i + 1} level ${k + 1} name`} placeholder="Level" value={l.name} onChange={(e) => level(r, l.id, { name: e.target.value })} className={`${field} !mt-0 !h-9 !w-36`} />
              <input aria-label={`Criterion ${i + 1} level ${k + 1} marks`} type="number" min={0} max={r.max} step="0.5" value={l.points} onChange={(e) => level(r, l.id, { points: Number(e.target.value) })} className={`${field} !mt-0 !h-9 !w-20`} />
              <input aria-label={`Criterion ${i + 1} level ${k + 1} description`} placeholder="What earns this level" value={l.description} onChange={(e) => level(r, l.id, { description: e.target.value })} className={`${field} !mt-0 !h-9 min-w-40 flex-1 !w-auto`} />
              <button type="button" aria-label={`Remove level ${k + 1}`} onClick={() => row(r.id, { levels: r.levels.filter((x) => x.id !== l.id) })} className={`${trash} !size-9`}><Trash2 size={14} aria-hidden /></button>
            </div>
          ))}
          <button type="button" className={`ml-3 ${link}`} onClick={() => row(r.id, { levels: r.levels?.length ? [...r.levels, { id: uid(), name: '', points: 0, description: '' }] : starterLevels(r.max) })}>{r.levels?.length ? 'Add level' : 'Add performance levels'}</button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" className={`inline-flex items-center gap-1.5 rounded-full border border-dashed border-night/25 px-4 py-2 text-sm font-medium hover:border-night/50 ${ring}`} onClick={() => onChange([...rubric, { id: uid(), name: '', max: Math.max(1, max - rubricTotal(rubric)), levels: [] }])}><Plus size={14} aria-hidden /> Add criterion</button>
        {rubric.length > 0 && <span className={note}>{rubricTotal(rubric)} of {max} marks</span>}
        {rubric.length > 0 && !rubricProblem(rubric, max) && name == null && <button type="button" className={link} onClick={() => setName('')}>Save as template</button>}
      </div>
      {name != null && (
        <div className="flex flex-wrap items-center gap-3">
          <input autoFocus aria-label="Template name" placeholder="Template name" value={name} onChange={(e) => setName(e.target.value)} className={`${field} !mt-0 !w-64`} />
          <button type="button" disabled={!name.trim()} className={`${link} disabled:opacity-35`} onClick={save}>Save</button>
          <button type="button" className={link} onClick={() => setName(null)}>Cancel</button>
        </div>
      )}
    </div>
  )
}

/* pick a level or type the marks for each criterion */
export function RubricGrader({ rubric, scores, onScore }) {
  return (
    <div className="space-y-3">
      {rubric.map((r) => (
        <fieldset key={r.id} className="space-y-2">
          <legend className="sr-only">{r.name}</legend>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>{r.name} (out of {r.max})</span>
            <input type="number" min={0} max={r.max} step="0.5" aria-label={r.name} value={scores[r.id] ?? ''} onChange={(e) => { const v = e.target.value === '' ? null : Number(e.target.value); if (v == null || (v >= 0 && v <= r.max)) onScore(r.id, v) }} className={`h-9 w-20 shrink-0 rounded-xl border border-night/12 bg-white px-3 text-sm tabular-nums ${ring}`} />
          </div>
          {r.levels?.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-4">
              {r.levels.map((l) => (
                <button key={l.id} type="button" aria-pressed={scores[r.id] === l.points} onClick={() => onScore(r.id, l.points)} className={`rounded-2xl border border-night/12 px-3 py-2 text-left text-xs aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-ink ${ring}`}>
                  <span className="block font-semibold">{l.name}, {l.points}</span>
                  {l.description && <span className="block opacity-70">{l.description}</span>}
                </button>
              ))}
            </div>
          )}
        </fieldset>
      ))}
    </div>
  )
}

/* with scores: the result. Without: what the work is judged on. */
export function RubricView({ rubric, scores }) {
  return (
    <ul className="divide-y divide-night/8 text-sm">
      {rubric.map((r) => {
        const got = scores?.[r.id]
        const reached = r.levels?.find((l) => l.points === got)
        return (
          <li key={r.id} className="py-2">
            <p className="flex justify-between gap-3"><span>{r.name}</span><span className="shrink-0 font-semibold tabular-nums">{scores ? `${got ?? '-'} of ${r.max}` : `${r.max} marks`}</span></p>
            {reached && <p className="text-xs text-night/55">{reached.name}{reached.description && `: ${reached.description}`}</p>}
            {!scores && r.levels?.length > 0 && <ul className="mt-1 space-y-0.5 text-xs text-night/55">{r.levels.map((l) => <li key={l.id}>{l.name} ({l.points}){l.description && `: ${l.description}`}</li>)}</ul>}
          </li>
        )
      })}
    </ul>
  )
}
