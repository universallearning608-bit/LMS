/* Pieces shared by the planner and the diary. */
import { ring } from '../../../../components/portal/ui'
import { Chip, field } from '../kit'

export const panel = 'rounded-2xl border border-night/8 bg-white shadow-sm shadow-night/5'
export const action = `flex h-9 items-center justify-center gap-1.5 rounded-lg border border-night/12 bg-white px-3 text-xs font-semibold hover:border-night/35 disabled:opacity-40 ${ring}`
export const solid = `${action} !border-night !bg-night text-ink`
/* side-panel fields share one corner radius */
export const sheet = '[&_input:not([type=checkbox],[type=radio])]:!rounded-lg [&_select]:!rounded-lg [&_textarea]:!rounded-lg'
export const footer = 'sticky bottom-0 z-10 -mx-5 -mb-5 border-t border-night/10 bg-white px-5 py-3 sm:-mx-6 sm:-mb-6 sm:px-6'

export function DateTile({ date, dark }) {
  const d = new Date(`${date}T12:00`)
  return (
    <span aria-hidden className={`grid size-14 shrink-0 place-content-center rounded-xl text-center ${dark ? 'bg-night text-ink' : 'bg-night/5'}`}>
      <span className={`text-[10px] font-bold tracking-wider uppercase ${dark ? 'text-mint' : 'text-night/50'}`}>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
      <span className="font-display text-xl leading-tight font-bold tabular-nums">{d.getDate()}</span>
    </span>
  )
}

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
    <div className="divide-y divide-night/8 rounded-xl border border-night/12">
      {units.map((u) => {
        const chosen = u.topics.filter((t) => picked.some((p) => p.id === t.id)).length
        const unfinished = u.topics.some((t) => ['partial', 'missed'].includes(status.get(t.id)))
        return (
          <details key={u.id} open={chosen > 0 || unfinished} className="px-3 py-1">
            <summary className={`flex cursor-pointer justify-between gap-3 py-2 text-sm font-semibold ${ring}`}><span>{u.title}</span>{chosen > 0 && <span className="text-xs font-normal text-night/55">{chosen} chosen</span>}</summary>
            <ul className="pb-2">
              {u.topics.map((t) => (
                <li key={t.id}>
                  <label className="-mx-2 flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-night/4 has-checked:bg-mint/20">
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
