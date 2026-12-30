/* Pieces shared by the planner and the diary. */
import { ring } from '../../../../components/portal/ui'
import { Chip, field } from '../kit'

export const error = 'mt-1 text-xs font-medium text-[#a4452b]'
export const StateChip = ({ state }) => (state === 'done' ? <Chip tone="good">Covered</Chip> : state === 'partial' ? <Chip tone="warn">Partly covered</Chip> : state === 'missed' ? <Chip tone="bad">Missed</Chip> : null)

/* a labelled box; `problem` shows under it once the box has been left */
export function Box({ label, value, onChange, rows = 2, hint, problem, ...props }) {
  return (
    <label className="block text-sm font-medium">{label}
      <textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} className={`${field} !h-auto py-3 font-normal`} {...props} />
      {problem ? <span className={`block ${error}`}>{problem}</span> : hint && <span className="mt-1 block text-xs font-normal text-night/50">{hint}</span>}
    </label>
  )
}

/* topics of the published curriculum, unit by unit; `status` marks those already taught */
export function TopicPicker({ units, picked, onChange, status }) {
  const toggle = (unit, topic) => onChange(picked.some((t) => t.id === topic.id) ? picked.filter((t) => t.id !== topic.id) : [...picked, { id: topic.id, unitId: unit.id, title: topic.title }])
  return (
    <div className="divide-y divide-night/8 rounded-2xl border border-night/12">
      {units.map((u) => {
        const chosen = u.topics.filter((t) => picked.some((p) => p.id === t.id)).length
        const unfinished = u.topics.some((t) => ['partial', 'missed'].includes(status.get(t.id)))
        return (
          <details key={u.id} open={chosen > 0 || unfinished} className="px-3 py-1">
            <summary className={`flex cursor-pointer justify-between gap-3 py-2 text-sm font-semibold ${ring}`}><span>{u.title}</span>{chosen > 0 && <span className="text-xs font-normal text-night/55">{chosen} chosen</span>}</summary>
            <ul className="pb-2">
              {u.topics.map((t) => (
                <li key={t.id}>
                  <label className="flex cursor-pointer items-center gap-3 py-1.5 text-sm">
                    <input type="checkbox" className="size-4 shrink-0 accent-night" checked={picked.some((p) => p.id === t.id)} onChange={() => toggle(u, t)} />
                    <span className="min-w-0 flex-1">{t.title}{t.subtopics.length > 0 && <span className="block text-xs text-night/50">{t.subtopics.join(', ')}</span>}</span>
                    <StateChip state={status.get(t.id)} />
                  </label>
                </li>
              ))}
            </ul>
          </details>
        )
      })}
    </div>
  )
}
