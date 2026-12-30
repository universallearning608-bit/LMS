/* Groups of resources and questions: topic bundles, teaching collections and templates. */
import { Archive, Copy, FolderInput, MoreHorizontal, Pencil, Plus, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Drawer, ring } from '../../../../components/portal/ui'
import { TYPE_NAMES } from '../../../../assessments/model'
import { COLLECTION_KINDS, KINDS, NO_FILTERS, dateText, filtered, isMine, matches, sorted } from '../../../../contentbank/model'
import { me, saveCollection, share } from '../../services/contentBank'
import { Chip, Empty, field, link, note } from '../kit'
import { Area } from '../content/parts'
import { Filters, Tick, accessText } from './parts'

export function CollectionForm({ collection, items = [], bank, onClose }) {
  const [v, setV] = useState(() => ({ title: '', description: '', subject: '', topic: '', kind: 'collection', items, ...collection }))
  const [query, setQuery] = useState('')
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const everything = [...bank.resources.map((x) => ({ t: 'r', x })), ...bank.questions.map((x) => ({ t: 'q', x }))]
  const has = (t, id) => v.items.some((i) => i.t === t && i.id === id)
  const flip = (t, id) => setV({ ...v, items: has(t, id) ? v.items.filter((i) => !(i.t === t && i.id === id)) : [...v.items, { t, id }] })
  const list = everything.filter(({ x }) => matches(x, query))
  const [matchAccess, setMatch] = useState(true)
  const shared = collection && collection.access !== 'private'
  const submit = (e) => {
    e.preventDefault()
    if (!v.title.trim()) return
    saveCollection({ title: v.title.trim(), description: v.description.trim(), subject: v.subject.trim(), topic: v.topic.trim(), kind: v.kind, items: v.items }, collection)
    if (shared && matchAccess) for (const t of ['r', 'q']) {
      const added = v.items.filter((i) => i.t === t && !collection.items.some((h) => h.t === t && h.id === i.id)).map((i) => i.id)
      if (added.length) share(t, added, collection.access, collection.sharedWith)
    }
    onClose()
  }
  const label = 'block text-sm font-medium'
  return (
    <Drawer wide title={collection ? 'Edit collection' : 'New collection'} onClose={onClose}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={label}>Name<input value={v.title} onChange={set('title')} className={field} /></label>
          <label className={label}>Kind<select value={v.kind} onChange={set('kind')} className={field}>{Object.entries(COLLECTION_KINDS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          <label className={label}>Subject<input value={v.subject} onChange={set('subject')} className={field} /></label>
          <label className={label}>Topic<input value={v.topic} onChange={set('topic')} className={field} /></label>
          <label className={`${label} sm:col-span-2`}>Description<Area rows={2} value={v.description} onChange={set('description')} /></label>
        </div>
        <fieldset>
          <legend className="text-sm font-medium">Contents ({v.items.length})</legend>
          <input type="search" aria-label="Search resources and questions" placeholder="Search resources and questions" value={query} onChange={(e) => setQuery(e.target.value)} className={field} />
          <ul className="mt-2 max-h-72 divide-y divide-night/8 overflow-y-auto rounded-2xl border border-night/10 px-3">
            {list.map(({ t, x }) => (
              <li key={t + x.id}><label className="flex cursor-pointer items-center gap-3 py-2.5 text-sm"><Tick label={x.title ?? x.text} checked={has(t, x.id)} onChange={() => flip(t, x.id)} /><span className="min-w-0"><span className="block truncate font-medium">{x.title ?? x.text}</span><span className="text-xs text-night/50">{t === 'r' ? KINDS[x.kind] : `Question, ${TYPE_NAMES[x.type].toLowerCase()}`}{isMine(x, me) ? '' : `, ${x.ownerName}`}</span></span></label></li>
            ))}
            {!list.length && <li className={`py-5 ${note}`}>Nothing matches.</li>}
          </ul>
        </fieldset>
        {shared && <label className="flex items-center gap-3 text-sm"><Tick label="Share new items like the collection" checked={matchAccess} onChange={() => setMatch(!matchAccess)} />Share newly added items of mine with the same people as this collection</label>}
        <Button type="submit" className="w-full" disabled={!v.title.trim()}>Save collection</Button>
      </form>
    </Drawer>
  )
}

export default function Collections({ bank, actions, search }) {
  const [filters, setFilters] = useState({ ...NO_FILTERS, search })
  const [sort, setSort] = useState('newest')
  const list = sorted(filtered(bank.collections, filters), sort)
  const icon = `grid size-9 place-items-center rounded-full text-night/60 hover:bg-night/6 hover:text-night ${ring}`
  return (
    <div>
      <div className="mb-3 flex justify-end"><Button onClick={() => actions.newCollection()}><Plus size={16} aria-hidden /> New collection</Button></div>
      <Filters all={bank.collections} value={filters} onChange={setFilters} types={Object.entries(COLLECTION_KINDS)} sort={sort} onSort={setSort} search="Search collections" />
      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((c) => {
          const mine = isMine(c, me)
          const r = c.items.filter((i) => i.t === 'r').map((i) => bank.resources.find((x) => x.id === i.id)).filter(Boolean)
          const q = c.items.filter((i) => i.t === 'q' && bank.questions.some((x) => x.id === i.id)).length
          return (
            <li key={c.id}>
              <Card className="flex h-full flex-col gap-2">
                <p className="flex flex-wrap items-center gap-2"><Chip>{COLLECTION_KINDS[c.kind]}</Chip>{c.access !== 'private' && <Chip tone="good">{mine ? `Shared: ${accessText(c)}` : `From ${c.ownerName}`}</Chip>}</p>
                <button type="button" onClick={() => actions.open('c', c)} className={`text-left ${ring}`}>
                  <span className="block font-display text-base font-semibold">{c.title}</span>
                  <span className="mt-0.5 line-clamp-2 text-sm text-night/60">{c.description}</span>
                </button>
                <p className="mt-auto text-xs text-night/50">{r.length} resource{r.length !== 1 && 's'}, {q} question{q !== 1 && 's'}{c.subject && ` · ${c.subject}`} · {dateText(c.updated)}</p>
                <div className="flex items-center gap-1 border-t border-night/8 pt-2">
                  <button type="button" className={`mr-auto ${link}`} onClick={() => actions.open('c', c)}>Open</button>
                  <button type="button" aria-label={`Add ${c.title} to a course`} title="Add to a course" disabled={!r.length} className={`${icon} disabled:opacity-25`} onClick={() => actions.use(r, c.title)}><FolderInput size={16} aria-hidden /></button>
                  <button type="button" aria-label={`${mine ? 'Duplicate' : 'Copy'} ${c.title}`} title={mine ? 'Duplicate' : 'Copy to my collections'} className={icon} onClick={() => actions.copy(c, 'c')}><Copy size={16} aria-hidden /></button>
                  {mine && <>
                    <button type="button" aria-label={`Edit ${c.title}`} title="Edit" className={icon} onClick={() => actions.edit(c, 'c')}><Pencil size={16} aria-hidden /></button>
                    <button type="button" aria-label={`Share ${c.title}`} title="Share" className={icon} onClick={() => actions.share([c], 'c')}><Share2 size={16} aria-hidden /></button>
                    <button type="button" aria-label={`Archive ${c.title}`} title="Archive" className={icon} onClick={() => actions.archive([c], 'c')}><Archive size={16} aria-hidden /></button>
                  </>}
                </div>
              </Card>
            </li>
          )
        })}
      </ul>
      {!list.length && <Empty>{Object.values(filters).some(Boolean) ? 'No collections match.' : 'No collections yet. Group the resources and questions of a topic to reuse them together.'}</Empty>}
    </div>
  )
}
