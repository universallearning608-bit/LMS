/* Pieces the Content Bank screens share. */
import { AudioLines, BookText, Code2, Database, File, FileText, Image, Layers, LayoutGrid, Link2, List, MessagesSquare, Presentation, Shapes, Video, Waypoints, FileQuestion, CircleHelp } from 'lucide-react'
import { useState } from 'react'
import { Button, Drawer, ring } from '../../../../components/portal/ui'
import { ACCESS, NO_FILTERS, SORTS } from '../../../../contentbank/model'
import { educators } from '../../services/tenant'
import { me } from '../../services/contentBank'
import { Pick, field, link, note } from '../kit'

const ICONS = { pdf: FileText, document: FileText, presentation: Presentation, video: Video, audio: AudioLines, image: Image, diagram: Waypoints, dataset: Database, code: Code2, link: Link2, note: BookText, activity: Shapes, discussion: MessagesSquare, other: File, question: CircleHelp, collection: Layers }
export function KindIcon({ kind, className = 'size-10' }) {
  const Icon = ICONS[kind] ?? FileQuestion
  return <span aria-hidden className={`grid shrink-0 place-items-center rounded-2xl bg-night/5 text-night/70 ${className}`}><Icon size={18} /></span>
}

export const Tick = ({ checked, onChange, label }) => <input type="checkbox" aria-label={label} checked={checked} onChange={onChange} className={`size-4 shrink-0 accent-night ${ring}`} />

export function useSelection() {
  const [ids, set] = useState([])
  return {
    ids, has: (id) => ids.includes(id), clear: () => set([]), set,
    flip: (id) => set((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])),
  }
}

/* shown only while something is selected */
export function SelectionBar({ count, clear, children }) {
  if (!count) return null
  return (
    <div role="region" aria-label="Selected items" className="sticky top-20 z-[5] mb-3 flex flex-wrap items-center gap-2 rounded-full bg-night py-2 pr-2 pl-5 text-ink max-sm:rounded-3xl">
      <p className="mr-auto text-sm font-medium">{count} selected</p>
      {children}
      <button type="button" onClick={clear} className="h-9 rounded-full px-3 text-sm text-ink/70 hover:text-ink focus-visible:outline-2 focus-visible:outline-mint">Clear</button>
    </div>
  )
}
export const Act = ({ icon: Icon, children, ...props }) => <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-medium hover:bg-white/18 focus-visible:outline-2 focus-visible:outline-mint" {...props}><Icon size={15} aria-hidden />{children}</button>

export function ViewToggle({ view, onChange }) {
  return (
    <div role="group" aria-label="Layout" className="flex gap-1 rounded-full border border-night/8 bg-white p-1">
      {[['list', 'List view', List], ['grid', 'Grid view', LayoutGrid]].map(([v, label, Icon]) => (
        <button key={v} type="button" aria-label={label} title={label} aria-pressed={view === v} onClick={() => onChange(v)} className={`grid size-9 place-items-center rounded-full text-night/55 aria-pressed:bg-night aria-pressed:text-ink ${ring}`}><Icon size={16} aria-hidden /></button>
      ))}
    </div>
  )
}

const unique = (list) => [...new Set(list.filter(Boolean))].sort((a, b) => a.localeCompare(b))
const DATES = [['', 'Any date'], ['7', 'Added in 7 days'], ['30', 'Added in 30 days'], ['365', 'Added in a year']]

/* one row of filters, built from what is actually in the list. `types` is [value, label] pairs */
export function Filters({ all, value, onChange, types, sort, onSort, children, search = 'Search' }) {
  const set = (k) => (v) => onChange({ ...value, [k]: v })
  const options = (label, list) => [['', label], ...list.map((x) => [x, x])]
  const active = Object.values(value).some(Boolean)
  return (
    <div className="mb-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input type="search" aria-label={search} placeholder={search} value={value.search} onChange={(e) => set('search')(e.target.value)} className={`${field} !mt-0 min-w-44 flex-1`} />
        {onSort && <Pick label="Sort by" value={sort} onChange={onSort} options={Object.entries(SORTS)} />}
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {Array.isArray(types) && <Pick label="Type" value={value.type} onChange={set('type')} options={[['', 'All types'], ...types]} />}
        <Pick label="Subject" value={value.subject} onChange={(v) => onChange({ ...value, subject: v, topic: '' })} options={options('All subjects', unique(all.map((x) => x.subject)))} />
        <Pick label="Topic" value={value.topic} onChange={set('topic')} options={options('All topics', unique(all.filter((x) => !value.subject || x.subject === value.subject).map((x) => x.topic)))} />
        <Pick label="Creator" value={value.creator} onChange={set('creator')} options={options('Any creator', unique(all.map((x) => x.ownerName)))} />
        <Pick label="Tag" value={value.tag} onChange={set('tag')} options={options('Any tag', unique(all.flatMap((x) => x.tags ?? [])))} />
        <Pick label="Date added" value={value.since} onChange={set('since')} options={DATES} />
        {active && <button type="button" className={link} onClick={() => onChange(NO_FILTERS)}>Clear filters</button>}
      </div>
    </div>
  )
}

export const accessText = (x) => (x.access === 'users' ? `${x.sharedWith.length} educator${x.sharedWith.length === 1 ? '' : 's'}` : x.access === 'department' ? x.department : ACCESS[x.access])

export function ShareDrawer({ title, initial, onSave, onClose }) {
  const [access, setAccess] = useState(initial.access ?? 'private')
  const [people, setPeople] = useState(initial.sharedWith ?? [])
  const hints = { private: 'Only you can see it.', users: 'Only the educators you pick.', department: `Educators in ${me.department}.`, institution: 'Every educator at your college.' }
  return (
    <Drawer title={title} onClose={onClose}>
      <div className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="sr-only">Who can see this</legend>
          {Object.entries(ACCESS).map(([v, t]) => (
            <label key={v} className="flex cursor-pointer gap-3 rounded-2xl border border-night/12 p-3 text-sm has-checked:border-night">
              <input type="radio" name="access" className="mt-1 accent-night" checked={access === v} onChange={() => setAccess(v)} />
              <span><span className="block font-semibold">{t}</span><span className={note}>{hints[v]}</span></span>
            </label>
          ))}
        </fieldset>
        {access === 'users' && (
          <fieldset className="rounded-2xl bg-night/4 p-3">
            <legend className="sr-only">Educators</legend>
            {educators.map((p) => (
              <label key={p.id} className="flex cursor-pointer items-center gap-3 py-1.5 text-sm"><Tick label={p.name} checked={people.includes(p.id)} onChange={() => setPeople(people.includes(p.id) ? people.filter((x) => x !== p.id) : [...people, p.id])} /><span>{p.name}<span className="block text-xs text-night/50">{p.department}</span></span></label>
            ))}
          </fieldset>
        )}
        <p className={note}>Other educators can preview, reuse and copy. Only you can change or delete it. Students never see it from here.</p>
        <Button className="w-full" disabled={access === 'users' && !people.length} onClick={() => { onSave(access, people); onClose() }}>Save sharing</Button>
      </div>
    </Drawer>
  )
}
