/* My resources (with folders) and, with `shared`, what other educators have shared. */
import { Archive, ChevronRight, Copy, FolderClosed, FolderInput, FolderPlus, FolderSymlink, Layers, Link2, MoreHorizontal, Pencil, Share2, Trash2, Upload as UploadIcon } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Drawer, Tabs, ring } from '../../../../components/portal/ui'
import { KINDS, NO_FILTERS, dateText, filtered, formatOf, isMine, sizeText, sorted } from '../../../../contentbank/model'
import { me, move, removeFolder, saveFolder } from '../../services/contentBank'
import { Chip, Empty, FormDrawer, field, link, note } from '../kit'
import { Act, Filters, KindIcon, SelectionBar, Tick, ViewToggle, accessText, useSelection } from './parts'

const VIEW_KEY = 'learnivora-bank-view'
const savedView = () => { try { return localStorage.getItem(VIEW_KEY) || 'list' } catch { return 'list' } }

export default function Resources({ bank, actions, folders, folderId, setFolderId, search, shared = false }) {
  const [filters, setFilters] = useState({ ...NO_FILTERS, search })
  const [sort, setSort] = useState('newest')
  const [view, setView] = useState(savedView)
  const [side, setSide] = useState('with')
  const [naming, setNaming] = useState(null)
  const [moving, setMoving] = useState(false)
  const [over, setOver] = useState(false)
  const selected = useSelection()
  const base = !shared ? bank.mine : side === 'with' ? bank.resources.filter((r) => !isMine(r, me)) : bank.mine.filter((r) => r.access !== 'private')
  const folder = folders.find((f) => f.id === folderId)
  const searching = Object.values(filters).some(Boolean)
  const scope = shared || searching ? base : base.filter((r) => (r.folderId ?? '') === (folder?.id ?? ''))
  const list = sorted(filtered(scope, filters), sort)
  const inside = shared || searching ? [] : folders.filter((f) => f.parentId === (folder?.id ?? ''))
  const picked = list.filter((r) => selected.has(r.id))
  const own = picked.every((r) => isMine(r, me))
  const trail = []
  for (let f = folder; f; f = folders.find((x) => x.id === f.parentId)) trail.unshift(f)
  const layout = (v) => { setView(v); try { localStorage.setItem(VIEW_KEY, v) } catch { /* lasts until the next page */ } }
  const open = (id) => { setFolderId(id); selected.clear() }

  const meta = (r) => [KINDS[r.kind], r.size ? `${formatOf(r)}, ${sizeText(r.size)}` : '', r.subject, shared ? r.ownerName : ''].filter(Boolean).join(' · ')
  const dates = (r) => `Added ${dateText(r.created)}${r.updated && r.updated.slice(0, 10) !== r.created.slice(0, 10) ? `, modified ${dateText(r.updated)}` : ''}`
  const more = (r) => <button type="button" aria-label={`Open ${r.title}`} title="Preview and actions" onClick={() => actions.open('r', r)} className={`grid size-9 shrink-0 place-items-center rounded-full text-night/55 hover:bg-night/6 ${ring}`}><MoreHorizontal size={17} aria-hidden /></button>
  const sharedChip = (r) => r.access !== 'private' && isMine(r, me) && <Chip tone="good">Shared: {accessText(r)}</Chip>

  return (
    <div onDragOver={(e) => { if (!shared && e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true) } }} onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
      onDrop={(e) => { if (shared || !e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); actions.upload([...e.dataTransfer.files]) }} className={over ? 'rounded-3xl outline-2 outline-offset-4 outline-night outline-dashed' : ''}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {shared ? <Tabs label="Shared resources" value={side} onChange={(v) => { setSide(v); selected.clear() }} options={[['with', 'Shared with me'], ['by', 'Shared by me']]} />
          : (
            <nav aria-label="Folder" className="mr-auto flex min-w-0 flex-wrap items-center gap-1 text-sm">
              <button type="button" onClick={() => open('')} className={`rounded-full px-2 py-1 ${trail.length ? link : 'font-semibold'}`}>All folders</button>
              {trail.map((f, i) => <span key={f.id} className="flex items-center gap-1"><ChevronRight size={14} aria-hidden className="text-night/40" /><button type="button" onClick={() => open(f.id)} className={i === trail.length - 1 ? 'font-semibold' : link}>{f.name}</button></span>)}
              {folder && <><button type="button" aria-label="Rename folder" title="Rename folder" onClick={() => setNaming(folder)} className={`ml-1 grid size-8 place-items-center rounded-full hover:bg-night/6 ${ring}`}><Pencil size={14} aria-hidden /></button>
                <button type="button" aria-label="Delete folder" title="Delete folder" onClick={async () => await removeFolder(folder) && open(folder.parentId)} className={`grid size-8 place-items-center rounded-full hover:bg-night/6 ${ring}`}><Trash2 size={14} aria-hidden /></button></>}
            </nav>
          )}
        <span className="ml-auto" />
        <ViewToggle view={view} onChange={layout} />
        {!shared && <>
          <Button variant="light" onClick={() => setNaming({})}><FolderPlus size={15} aria-hidden /> New folder</Button>
          <Button variant="light" onClick={() => actions.addLink()}><Link2 size={15} aria-hidden /> Add link</Button>
          <Button onClick={() => actions.upload()}><UploadIcon size={15} aria-hidden /> Upload</Button>
        </>}
      </div>

      <Filters all={base} value={filters} onChange={setFilters} types={Object.entries(KINDS).filter(([k]) => base.some((r) => r.kind === k))} sort={sort} onSort={setSort} search={shared ? 'Search shared resources' : 'Search my resources'} />

      <SelectionBar count={picked.length} clear={selected.clear}>
        <Act icon={FolderInput} onClick={() => actions.use(picked)}>Add to course</Act>
        <Act icon={Layers} onClick={() => actions.collect(picked.map((r) => ({ t: 'r', id: r.id })))}>Add to collection</Act>
        {own ? <>
          <Act icon={FolderSymlink} onClick={() => setMoving(true)}>Move</Act>
          <Act icon={Share2} onClick={() => actions.share(picked)}>Share</Act>
          <Act icon={Archive} onClick={() => { actions.archive(picked); selected.clear() }}>Archive</Act>
          <Act icon={Trash2} onClick={async () => await actions.destroy('r', picked) && selected.clear()}>Delete</Act>
        </> : <Act icon={Copy} onClick={() => { picked.forEach((r) => actions.copy(r, 'r')); selected.clear() }}>Copy to my library</Act>}
      </SelectionBar>

      {inside.length > 0 && (
        <ul aria-label="Folders" className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {inside.map((f) => (
            <li key={f.id}><button type="button" onClick={() => open(f.id)} className={`flex w-full items-center gap-3 rounded-2xl border border-night/8 bg-white px-4 py-3 text-left text-sm hover:border-night/30 ${ring}`}>
              <FolderClosed size={18} aria-hidden className="shrink-0 text-night/55" /><span className="min-w-0 flex-1 truncate font-medium">{f.name}</span><span className="text-xs text-night/50">{base.filter((r) => r.folderId === f.id).length + folders.filter((x) => x.parentId === f.id).length}</span>
            </button></li>
          ))}
        </ul>
      )}

      {list.length > 0 && (view === 'list' ? (
        <Card className="!p-0">
          <label className="flex items-center gap-3 border-b border-night/8 px-4 py-2.5 text-xs text-night/55"><Tick label="Select all" checked={picked.length === list.length} onChange={() => selected.set(picked.length === list.length ? [] : list.map((r) => r.id))} />{list.length} resource{list.length > 1 && 's'}{searching && !shared && ' in all folders'}</label>
          <ul className="divide-y divide-night/6">
            {list.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                <Tick label={`Select ${r.title}`} checked={selected.has(r.id)} onChange={() => selected.flip(r.id)} />
                <KindIcon kind={r.kind} />
                <button type="button" onClick={() => actions.open('r', r)} className={`min-w-0 flex-1 text-left ${ring}`}>
                  <span className="block truncate text-sm font-semibold">{r.title}</span>
                  <span className="block truncate text-xs text-night/55">{meta(r)}</span>
                  <span className="block truncate text-xs text-night/45">{dates(r)}</span>
                </button>
                <span className="flex shrink-0 items-center gap-2 max-md:hidden">{sharedChip(r)}</span>
                {more(r)}
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => (
            <li key={r.id}>
              <Card className={`h-full !p-4 ${selected.has(r.id) ? '!border-night' : ''}`}>
                <div className="flex items-start justify-between gap-2"><Tick label={`Select ${r.title}`} checked={selected.has(r.id)} onChange={() => selected.flip(r.id)} /><KindIcon kind={r.kind} className="size-12" />{more(r)}</div>
                <button type="button" onClick={() => actions.open('r', r)} className={`mt-3 block w-full text-left ${ring}`}>
                  <span className="line-clamp-2 text-sm font-semibold">{r.title}</span>
                  <span className="mt-1 block text-xs text-night/55">{meta(r)}</span>
                  <span className="block text-xs text-night/45">{dates(r)}</span>
                </button>
                <div className="mt-2">{sharedChip(r)}</div>
              </Card>
            </li>
          ))}
        </ul>
      ))}
      {!list.length && (searching ? <Empty>Nothing matches these filters.</Empty>
        : shared ? <Empty>{side === 'with' ? 'No one has shared a resource with you yet.' : 'You have not shared anything yet. Open a resource and choose Share.'}</Empty>
          : !inside.length && <Empty>{folder ? 'This folder is empty.' : 'No resources yet.'} Drop files here, or <button type="button" className={link} onClick={() => actions.upload()}>upload some</button>.</Empty>)}

      {naming && <FormDrawer title={naming.id ? 'Rename folder' : 'New folder'} initial={naming} onClose={() => setNaming(null)} fields={[{ name: 'name', label: 'Name', required: true }]} onSubmit={(v) => saveFolder(v.name, folder?.id ?? '', naming.id ? naming : null)} />}
      {moving && (
        <Drawer title={`Move ${picked.length} resource${picked.length > 1 ? 's' : ''}`} onClose={() => setMoving(false)}>
          <ul className="space-y-1">
            {[{ id: '', path: 'No folder (top level)' }, ...folders].map((f) => <li key={f.id}><button type="button" className={`w-full rounded-2xl border border-night/10 px-4 py-3 text-left text-sm hover:border-night ${ring}`} onClick={() => { move(picked.map((r) => r.id), f.id); selected.clear(); setMoving(false) }}>{f.path}</button></li>)}
          </ul>
          <p className={`mt-3 ${note}`}>Make a new folder first if the one you want is not listed.</p>
        </Drawer>
      )}
    </div>
  )
}
