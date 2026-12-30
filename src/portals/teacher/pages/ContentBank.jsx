/* The Content Bank: a library of reusable resources and questions. It publishes nothing; material reaches
   students only when added to a course or examination and published there. */
import { Search as SearchIcon } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Drawer, Tabs, ring } from '../../../components/portal/ui'
import { TYPE_NAMES } from '../../../assessments/model'
import { COLLECTION_KINDS, KINDS, matches } from '../../../contentbank/model'
import Archived from '../components/contentbank/Archived'
import Collections, { CollectionForm } from '../components/contentbank/Collections'
import Overview from '../components/contentbank/Overview'
import Preview from '../components/contentbank/Preview'
import QuestionForm from '../components/contentbank/QuestionForm'
import Questions from '../components/contentbank/Questions'
import ResourceForm from '../components/contentbank/ResourceForm'
import Resources from '../components/contentbank/Resources'
import Upload from '../components/contentbank/Upload'
import UseInCourse from '../components/contentbank/UseInCourse'
import { KindIcon, ShareDrawer } from '../components/contentbank/parts'
import { Empty, field, note } from '../components/kit'
import { addToCollection, archive, copyToMine, destroy, restore, share, useBank } from '../services/contentBank'

const VIEWS = [['overview', 'Overview'], ['resources', 'My resources'], ['questions', 'Question repository'], ['shared', 'Shared library'], ['collections', 'Collections'], ['archived', 'Archived']]

/* folders in tree order, each with its full path */
function tree(folders, parent = '', prefix = '') {
  return folders.filter((f) => f.parentId === parent).sort((a, b) => a.name.localeCompare(b.name)).flatMap((f) => [{ ...f, path: prefix + f.name }, ...tree(folders, f.id, `${prefix}${f.name} / `)])
}

export default function ContentBank({ only }) {
  const bank = useBank()
  const [view, setView] = useState(() => { const v = only ?? new URLSearchParams(window.location.search).get('view'); return VIEWS.some(([k]) => k === v) ? v : 'overview' })
  const [folderId, setFolderId] = useState('')
  const [query, setQuery] = useState('')
  const [panel, setPanel] = useState(null)
  const folders = tree(bank.folders)
  const subjects = [...new Set([...bank.resources, ...bank.questions].map((x) => x.subject).filter(Boolean))].sort()
  const close = () => setPanel(null)
  const go = (v) => {
    setView(v)
    setQuery('')
    if (!only) window.history.replaceState(null, '', v === 'overview' ? window.location.pathname : `?view=${v}`)
  }
  const fresh = (t, x) => (t === 'r' ? bank.resources : t === 'q' ? bank.questions : bank.collections).find((y) => y.id === x.id) ?? bank.archived.find((y) => y.t === t && y.id === x.id)

  const actions = {
    open: (t, x) => setPanel({ type: 'preview', t, id: x.id }),
    upload: (files) => setPanel({ type: 'upload', files }),
    addLink: () => setPanel({ type: 'resource' }),
    addQuestion: () => setPanel({ type: 'question' }),
    newCollection: (items) => setPanel({ type: 'collection', items }),
    edit: (x, t = panel?.t ?? 'r') => setPanel({ type: { r: 'resource', q: 'question', c: 'collection' }[t], x }),
    share: (list, t = panel?.t ?? 'r') => setPanel({ type: 'share', t, list }),
    use: (list, title) => setPanel({ type: 'use', list, title }),
    collect: (items) => setPanel({ type: 'collect', items }),
    archive: (list, t = panel?.t ?? 'r') => archive(t, list.map((x) => x.id)),
    restore: (list, t = 'r') => restore(t, list.map((x) => x.id)),
    copy: (x, t = panel?.t ?? 'r') => copyToMine(t, x),
    destroy: (t, list) => destroy(t, list, bank.classes),
  }

  const found = query.trim() ? [['Resources', 'r', bank.resources], ['Questions', 'q', bank.questions], ['Collections', 'c', bank.collections]].map(([title, t, list]) => [title, t, list.filter((x) => matches(x, query))]) : []
  const previewing = panel?.type === 'preview' && fresh(panel.t, { id: panel.id })
  const screens = { overview: Overview, resources: Resources, questions: Questions, shared: Resources, collections: Collections, archived: Archived }
  const Screen = screens[view]

  return (
    <>
      {!only && (
        <div className="mb-4 space-y-3">
          <label className="relative block">
            <span className="sr-only">Search the Content Bank</span>
            <SearchIcon size={17} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-night/40" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search resources, questions and collections" className={`${field} !mt-0 !h-12 !pl-11`} />
          </label>
          <Tabs label="Content Bank sections" value={query.trim() ? '' : view} onChange={go} options={VIEWS} />
        </div>
      )}

      {query.trim() ? (
        <div className="space-y-3">
          {found.filter(([, , list]) => list.length).map(([title, t, list]) => (
            <Card key={t}>
              <h2 className="font-display text-base font-semibold">{title} <span className="font-normal text-night/45">{list.length}</span></h2>
              <ul className="mt-1 divide-y divide-night/6">
                {list.map((x) => (
                  <li key={x.id}><button type="button" onClick={() => actions.open(t, x)} className={`flex w-full items-center gap-3 py-2.5 text-left ${ring}`}>
                    <KindIcon kind={t === 'r' ? x.kind : t === 'q' ? 'question' : 'collection'} />
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{x.title ?? x.text}</span><span className="block truncate text-xs text-night/50">{t === 'r' ? KINDS[x.kind] : t === 'q' ? TYPE_NAMES[x.type] : COLLECTION_KINDS[x.kind]}{x.subject && ` · ${x.subject}`} · {x.ownerName}</span></span>
                  </button></li>
                ))}
              </ul>
            </Card>
          ))}
          {found.every(([, , list]) => !list.length) && <Empty>Nothing in the Content Bank matches “{query.trim()}”.</Empty>}
        </div>
      ) : <Screen key={view} bank={bank} actions={actions} go={go} folders={folders} folderId={folderId} setFolderId={setFolderId} shared={view === 'shared'} search="" />}

      {previewing && <Preview key={panel.t + panel.id} t={panel.t} x={previewing} classes={bank.classes} resources={bank.resources} questions={bank.questions} onClose={close}
        actions={{ ...actions, edit: (x) => actions.edit(x, panel.t), share: (list) => actions.share(list, panel.t), archive: (list) => actions.archive(list, panel.t), copy: (x) => actions.copy(x, panel.t) }} />}
      {panel?.type === 'upload' && <Upload mine={bank.mine} storage={bank.storage} folders={folders} folderId={folderId} subjects={subjects} initialFiles={panel.files} onClose={close} />}
      {panel?.type === 'resource' && <ResourceForm resource={panel.x} mine={bank.mine} folders={folders} folderId={folderId} subjects={subjects} classes={bank.classes} storage={bank.storage} onClose={close} />}
      {panel?.type === 'question' && <QuestionForm question={panel.x} mine={bank.myQuestions} subjects={subjects} onClose={close} />}
      {panel?.type === 'collection' && <CollectionForm collection={panel.x} items={panel.items} bank={bank} onClose={close} />}
      {panel?.type === 'share' && <ShareDrawer title={panel.list.length === 1 ? `Share “${panel.list[0].title ?? 'question'}”` : `Share ${panel.list.length} items`} initial={panel.list.length === 1 ? panel.list[0] : {}} onClose={close}
        onSave={(access, people) => {
          share(panel.t, panel.list.map((x) => x.id), access, people)
          /* a shared collection is no use if its contents stay private */
          if (panel.t === 'c' && access !== 'private') for (const c of panel.list) for (const t of ['r', 'q']) {
            const ids = c.items.filter((i) => i.t === t).map((i) => i.id)
            if (ids.length) share(t, ids, access, people)
          }
        }} />}
      {panel?.type === 'use' && <UseInCourse resources={panel.list} title={panel.title} classes={bank.classes} onClose={close} />}
      {panel?.type === 'collect' && (
        <Drawer title={`Add ${panel.items.length} to a collection`} onClose={close}>
          <ul className="space-y-2">
            {bank.myCollections.map((c) => <li key={c.id}><button type="button" className={`w-full rounded-2xl border border-night/10 px-4 py-3 text-left text-sm hover:border-night ${ring}`} onClick={() => { addToCollection(c.id, panel.items); close() }}><span className="block font-semibold">{c.title}</span><span className={note}>{c.items.length} items</span></button></li>)}
          </ul>
          <Button className="mt-4 w-full" onClick={() => actions.newCollection(panel.items)}>New collection with these</Button>
        </Drawer>
      )}
    </>
  )
}
