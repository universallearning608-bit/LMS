/* One class's learning content: units, modules (weeks), topics and items, plus student engagement. */
import { ArrowDown, ArrowUp, Copy, Pencil, Plus, Recycle, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Progress, Tabs, ring } from '../../../../components/portal/ui'
import { ICONS } from '../../../../content/icons'
import { TYPES, blankItem, statusOf } from '../../../../content/model'
import Chooser from '../../components/content/Chooser'
import Editor, { NEW } from '../../components/content/Editor'
import Panel from '../../components/content/Panel'
import Engagement from '../../components/content/Engagement'
import { Chip, FormDrawer, field, link, note } from '../../components/kit'
import { classTitle } from '../../lib/classes'
import { active, niceWhen } from '../../lib/grades'
import { confirm, toast } from '../../services/notify'
import { uid, update, updateClass, usedBytes, useData } from '../../services/teacherApi'

const mb = (bytes) => (bytes / 1048576).toFixed(1)
const iconButton = `grid size-8 shrink-0 place-items-center rounded-full text-night/55 hover:bg-night/6 hover:text-night disabled:opacity-25 ${ring}`
const IconButton = ({ label, icon: Icon, ...props }) => <button type="button" aria-label={label} title={label} className={iconButton} {...props}><Icon size={15} aria-hidden /></button>
/* a copy starts as a draft, with nothing that points back at the class it came from */
const copyItem = (item) => ({ ...structuredClone(item), id: uid(), status: 'draft', publishAt: '', requires: '', topic: '' })

export default function Content({ cls }) {
  const [panel, setPanel] = useState(null)
  const [editing, setEditing] = useState(null) // { item, moduleId, isNew }
  const [view, setView] = useState('content')
  const [show, setShow] = useState('all')
  const { templates, classes } = useData()
  const students = active(cls)
  const used = usedBytes(cls)
  const change = (id, fn, text) => updateClass(cls.id, (c) => fn(c.modules.find((m) => m.id === id), c), text)
  const move = (i, by) => updateClass(cls.id, (c) => { const [m] = c.modules.splice(i, 1); c.modules.splice(i + by, 0, m) })

  /* the editor can name a new module or topic, so nothing has to be set up beforehand */
  const save = (item, { moduleId, moduleTitle, topicTitle, show }) => {
    updateClass(cls.id, (c) => {
      const from = c.modules.find((m) => m.items.some((i) => i.id === item.id))
      let to = c.modules.find((m) => m.id === moduleId)
      if (moduleId === NEW) {
        to = { id: uid(), title: moduleTitle, unit: c.modules.at(-1)?.unit ?? '', week: `Week ${c.modules.length + 1}`, requires: '', published: false, taught: false, topics: [], items: [] }
        c.modules.push(to)
      }
      if (show) to.published = true
      let done = item
      if (item.topic === NEW) {
        done = { ...item, topic: uid() }
        to.topics = [...(to.topics ?? []), { id: done.topic, title: topicTitle }]
      }
      if (from === to) to.items = to.items.map((i) => (i.id === item.id ? done : i))
      else {
        if (from) from.items = from.items.filter((i) => i.id !== item.id)
        to.items.push(done)
      }
    }, `${{ draft: 'Saved draft', published: 'Published', scheduled: 'Scheduled' }[item.status]}: ${item.title}`)
    setEditing(null)
    window.scrollTo(0, 0)
  }
  const create = (item, moduleId) => { setEditing({ item, moduleId, isNew: true }); setPanel(null) }

  function panels() {
    return (
      <>
      {panel?.type === 'add' && panel.module && (
        <Panel title="What would you like to add here?" onClose={() => setPanel(null)}>
          <Chooser onPick={(item) => create(item, panel.module)} />
        </Panel>
      )}
      {panel?.type === 'reuse' && <Reuse classes={classes} cls={cls} moduleId={panel.module} onClose={() => setPanel(null)} onUse={(item, from) => updateClass(cls.id, (c) => {
        let to = c.modules.find((m) => m.id === panel.module)
        /* in an empty class the copy brings a module of the same name with it */
        if (!to) to = c.modules.find((m) => m.title === from) ?? c.modules[c.modules.push({ id: uid(), title: from, unit: '', week: `Week ${c.modules.length + 1}`, requires: '', published: false, taught: false, topics: [], items: [] }) - 1]
        to.items.push(copyItem(item))
      }, `Added a draft copy of ${item.title}`)} />}
      {panel?.type === 'copy' && <CopyTo classes={classes.filter((c) => c.status !== 'archived')} cls={cls} panel={panel} onClose={() => setPanel(null)} />}
      {panel?.type === 'topic' && <FormDrawer wrap={Panel} title={panel.topic ? 'Rename topic' : 'Add topic'} initial={panel.topic} onClose={() => setPanel(null)} fields={[{ name: 'title', label: 'Topic', required: true }]}
        onSubmit={(v) => change(panel.module, (m) => { m.topics ??= []; if (panel.topic) m.topics.find((t) => t.id === panel.topic.id).title = v.title; else m.topics.push({ id: uid(), title: v.title }) }, `${panel.topic ? 'Renamed' : 'Added'} topic ${v.title}`)} />}

      {panel?.type === 'templates' && (
        <Panel title="Content templates" onClose={() => setPanel(null)}>
          <p className={note}>A template adds a hidden module with draft pages ready to fill.</p>
          <ul className="mt-3 divide-y divide-night/8">
            {templates.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span><strong>{t.title}</strong><span className="block text-night/55">{t.items.join(', ')}</span></span>
                <span className="flex gap-3">
                  <button type="button" className={link} onClick={() => { updateClass(cls.id, (c) => { c.modules.push({ id: uid(), title: t.title, unit: c.modules.at(-1)?.unit ?? '', week: `Week ${c.modules.length + 1}`, requires: '', published: false, taught: false, topics: [], items: t.items.map((title) => ({ ...blankItem('note'), title })) }) }, `Added module from ${t.title}`); setPanel(null) }}>Use</button>
                  <button type="button" className={link} onClick={() => update((d) => { d.templates = d.templates.filter((x) => x.id !== t.id) })}>Delete</button>
                </span>
              </li>
            ))}
          </ul>
          <Button className="mt-3" variant="light" onClick={() => setPanel({ type: 'template' })}>New template</Button>
        </Panel>
      )}
      {panel?.type === 'template' && <FormDrawer wrap={Panel} title="New template" onClose={() => setPanel(null)} fields={[{ name: 'title', label: 'Name', required: true }, { name: 'items', label: 'Headings, one per line', type: 'textarea', required: true }]}
        onSubmit={(v) => update((d) => { d.templates.push({ id: uid(), title: v.title, items: v.items.split('\n').map((x) => x.trim()).filter(Boolean) }) })} />}

      {panel?.type === 'module' && (
        <FormDrawer wrap={Panel} title={panel.module ? 'Edit module' : 'Add module'} initial={panel.module ?? { unit: cls.modules.at(-1)?.unit ?? '', week: `Week ${cls.modules.length + 1}` }} onClose={() => setPanel(null)}
          fields={[
            { name: 'title', label: 'Module title', required: true },
            { name: 'unit', label: 'Unit (optional)', hint: 'Modules with the same unit are grouped. For example: Unit 2: Trees' },
            { name: 'week', label: 'Week', required: true },
            { name: 'requires', label: 'Opens after', type: 'select', options: [['', 'Open straight away'], ...cls.modules.slice(0, panel.module ? cls.modules.findIndex((m) => m.id === panel.module.id) : undefined).map((m) => [m.id, m.title])] },
          ]}
          onSubmit={(v) => (panel.module ? change(panel.module.id, (m) => Object.assign(m, v), `Edited module ${v.title}`) : updateClass(cls.id, (c) => { c.modules.push({ ...v, id: uid(), published: false, taught: false, topics: [], items: [] }) }, `Added module ${v.title}`))} />
      )}
      </>
    )
  }

  if (editing) return <Editor key={editing.item.id} cls={cls} initial={editing.item} moduleId={editing.moduleId} isNew={editing.isNew} onSave={save} onClose={() => setEditing(null)} />

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs label="Course materials view" value={view} onChange={setView} options={[['content', 'Content'], ['engagement', 'Engagement']]} />
        {view === 'content' && <>
          <div className="ml-auto w-44">
            <p className="mb-1 text-xs text-night/55">Storage: {mb(used)} of {cls.storageMB} MB</p>
            <Progress value={Math.min(100, (used / (cls.storageMB * 1048576)) * 100)} label="Storage used" />
          </div>
          <Button variant="light" onClick={() => setPanel({ type: 'templates' })}>Templates</Button>
          <Button onClick={() => setPanel({ type: 'add' })}><Plus size={16} aria-hidden /> Create</Button>
        </>}
      </div>

      {view === 'engagement' ? <Engagement cls={cls} /> : (
        <>
          {(!cls.modules.length || (panel?.type === 'add' && !panel.module)) && (
            <Panel title="What would you like to create?" onClose={cls.modules.length ? () => setPanel(null) : undefined}>
              <p className={`mb-3 ${note}`}>{cls.modules.length ? 'Pick a kind, then choose how you want to make it.' : 'This class has no content yet. Pick a kind below and you will be guided from there; the module can be named as you go.'}</p>
              <Chooser onPick={(item) => create(item, cls.modules.at(-1)?.id)} />
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-night/8 pt-3">
                <span className={note}>Or</span>
                <button type="button" className={link} onClick={() => setPanel({ type: 'module' })}>Plan your weeks first</button>
                <button type="button" className={link} onClick={() => setPanel({ type: 'templates' })}>Start from a template</button>
                <button type="button" className={link} onClick={() => setPanel({ type: 'reuse' })}>Reuse from another class</button>
              </div>
            </Panel>
          )}
          {panel && !panel.module && ['module', 'templates', 'template'].includes(panel.type) && panels()}
          {panel?.type === 'reuse' && !panel.module && panels()}
          {cls.modules.length > 0 && (
            <div className="mb-4"><Tabs label="Show content type" value={show} onChange={setShow} options={[['all', 'All'], ...Object.entries(TYPES).map(([k, t]) => [k, t.short])]} /></div>
          )}
          <div className="space-y-3">
            {cls.modules.map((m, i) => {
              const needs = cls.modules.find((x) => x.id === m.requires)
              const topics = m.topics ?? []
              const groups = [...topics, { id: '', title: topics.length ? 'Other material' : '' }]
              const inTopic = (tid) => m.items.filter((it) => (topics.some((t) => t.id === it.topic) ? it.topic : '') === tid)
              const swap = (list, n, by) => change(m.id, (x) => {
                const a = x.items.findIndex((y) => y.id === list[n].id)
                const b = x.items.findIndex((y) => y.id === list[n + by].id)
                ;[x.items[a], x.items[b]] = [x.items[b], x.items[a]]
              })
              return (
                <div key={m.id}>
                  {m.unit && m.unit !== cls.modules[i - 1]?.unit && <h3 className="mt-5 mb-2 text-sm font-semibold text-night/55">{m.unit}</h3>}
                  <Card>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className={note}>{m.week}{needs && `, opens after “${needs.title}”`}</p>
                        <h4 className="font-display text-lg font-semibold tracking-tight">{m.title}</h4>
                      </div>
                      <div className="flex items-center gap-1">
                        <Chip tone={m.published ? 'good' : 'plain'}>{m.published ? `Visible to ${students.length} students` : 'Hidden'}</Chip>
                        <IconButton label="Move module up" icon={ArrowUp} disabled={i === 0} onClick={() => move(i, -1)} />
                        <IconButton label="Move module down" icon={ArrowDown} disabled={i === cls.modules.length - 1} onClick={() => move(i, 1)} />
                      </div>
                    </div>

                    {groups.map((t) => {
                      const list = inTopic(t.id)
                      const visible = list.filter((it) => show === 'all' || it.type === show)
                      if (!t.id && !list.length) return null
                      if (show !== 'all' && !visible.length) return null
                      return (
                        <div key={t.id || 'none'} className="mt-4">
                          {t.title && (
                            <div className="flex items-center gap-1 border-b border-night/10 pb-1">
                              <h5 className="mr-auto text-sm font-semibold">{t.title}</h5>
                              {t.id && <>
                                <button type="button" className={link} onClick={() => setEditing({ item: { ...blankItem('note'), topic: t.id }, moduleId: m.id, isNew: true })}>Add notes</button>
                                <IconButton label="Rename topic" icon={Pencil} onClick={() => setPanel({ type: 'topic', module: m.id, topic: t })} />
                                <IconButton label="Delete topic" icon={Trash2} onClick={async () => await confirm(`Delete the topic “${t.title}”?`, 'Its content stays in the module.') && change(m.id, (x) => { x.topics = x.topics.filter((y) => y.id !== t.id); x.items.forEach((y) => { if (y.topic === t.id) y.topic = '' }) }, `Deleted topic ${t.title}`)} />
                              </>}
                            </div>
                          )}
                          <ul className="divide-y divide-night/8">
                            {visible.map((it) => {
                              const n = list.indexOf(it)
                              const Icon = ICONS[it.type]
                              const status = statusOf(it)
                              const need = cls.modules.flatMap((x) => x.items).find((x) => x.id === it.requires)
                              const opened = students.filter((s) => cls.progress?.[s.id]?.[it.id]?.opened).length
                              return (
                                <li key={it.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-night/5"><Icon size={17} aria-hidden /></span>
                                  <button type="button" onClick={() => setEditing({ item: it, moduleId: m.id })} className={`min-w-0 flex-1 basis-48 text-left ${ring}`}>
                                    <span className="block truncate text-sm font-semibold">{it.title}</span>
                                    <span className="block truncate text-xs text-night/55">
                                      {TYPES[it.type].label}
                                      {it.linkId && ', linked to Content Bank'}
                                      {status === 'scheduled' && `, opens ${niceWhen(it.publishAt)}`}
                                      {need && `, after “${need.title}”`}
                                      {status === 'published' && m.published && students.length > 0 && `, opened by ${opened} of ${students.length}`}
                                    </span>
                                  </button>
                                  <Chip tone={status === 'published' ? 'good' : status === 'scheduled' ? 'warn' : 'plain'}>{{ published: 'Published', scheduled: 'Scheduled', draft: 'Draft' }[status]}</Chip>
                                  <span className="ml-auto flex">
                                    <IconButton label={`Move ${it.title} up`} icon={ArrowUp} disabled={n === 0 || show !== 'all'} onClick={() => swap(list, n, -1)} />
                                    <IconButton label={`Move ${it.title} down`} icon={ArrowDown} disabled={n === list.length - 1 || show !== 'all'} onClick={() => swap(list, n, 1)} />
                                    <IconButton label={`Edit ${it.title}`} icon={Pencil} onClick={() => setEditing({ item: it, moduleId: m.id })} />
                                    <IconButton label={`Copy ${it.title} to another class`} icon={Copy} onClick={() => setPanel({ type: 'copy', item: it })} />
                                    <IconButton label={`Delete ${it.title}`} icon={Trash2} onClick={async () => await confirm(`Delete “${it.title}”?`) && updateClass(cls.id, (c) => { for (const x of c.modules) { x.items = x.items.filter((y) => y.id !== it.id); x.items.forEach((y) => { if (y.requires === it.id) y.requires = '' }) } }, `Removed ${it.title}`)} />
                                  </span>
                                </li>
                              )
                            })}
                          </ul>
                          {t.id && !list.length && <p className={`py-2 ${note}`}>Nothing in this topic yet.</p>}
                        </div>
                      )
                    })}

                    {panel && (panel.module === m.id || panel.module?.id === m.id || panel.item && m.items.some((x) => x.id === panel.item.id)) && <div className="mt-4">{panels()}</div>}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Button onClick={() => setPanel({ type: 'add', module: m.id })}><Plus size={15} aria-hidden /> Add content</Button>
                      <Button variant="light" onClick={() => setPanel({ type: 'reuse', module: m.id })}><Recycle size={15} aria-hidden /> Reuse</Button>
                      <Button variant="light" onClick={() => setPanel({ type: 'topic', module: m.id })}>Add topic</Button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4 border-t border-night/8 pt-3">
                      <button type="button" className={link} onClick={() => change(m.id, (x) => { x.published = !x.published }, `${m.published ? 'Hid' : 'Published'} module ${m.title}`)}>{m.published ? 'Hide module' : 'Publish module'}</button>
                      <button type="button" className={link} onClick={() => change(m.id, (x) => { x.taught = !x.taught })}>{m.taught ? 'Taught ✓ (undo)' : 'Mark as taught'}</button>
                      <button type="button" className={link} onClick={() => setPanel({ type: 'module', module: m })}>Edit module</button>
                      <button type="button" className={link} onClick={() => setPanel({ type: 'copy', module: m })}>Copy to class</button>
                      <button type="button" className={link} onClick={async () => await confirm(`Delete “${m.title}” and its content?`) && updateClass(cls.id, (c) => { c.modules = c.modules.filter((x) => x.id !== m.id); c.modules.forEach((x) => { if (x.requires === m.id) x.requires = '' }) }, `Deleted module ${m.title}`)}>Delete</button>
                    </div>
                  </Card>
                </div>
              )
            })}
          </div>
          <p className="mt-4"><a className={link} href={`/teacher/class?id=${cls.id}&tab=announcements`}>Post a course announcement</a></p>
        </>
      )}

    </>
  )
}

/* bring a copy of anything already made, in this class or another */
function Reuse({ classes, cls, moduleId, onUse, onClose }) {
  const [query, setQuery] = useState('')
  const all = classes.flatMap((c) => c.modules.filter((m) => !(c.id === cls.id && m.id === moduleId)).flatMap((m) => m.items.map((item) => ({ item, module: m.title, from: `${c.id === cls.id ? 'This class' : classTitle(c)}, ${m.title}` }))))
  const list = all.filter((x) => `${x.item.title} ${x.from} ${TYPES[x.item.type].label}`.toLowerCase().includes(query.toLowerCase()))
  return (
    <Panel title="Reuse existing material" onClose={onClose}>
      <input type="search" aria-label="Search material" placeholder="Search by title, type or class" value={query} onChange={(e) => setQuery(e.target.value)} className={field} />
      <ul className="mt-3 max-h-80 divide-y divide-night/8 overflow-y-auto">
        {list.map(({ item, from, module }) => (
          <li key={from + item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
            <span className="min-w-0"><span className="block truncate font-medium">{item.title}</span><span className="block truncate text-xs text-night/55">{TYPES[item.type].label}. {from}</span></span>
            <button type="button" className={link} onClick={() => onUse(item, module)}>Add</button>
          </li>
        ))}
        {!list.length && <li className="py-6 text-sm text-night/55">Nothing matches.</li>}
      </ul>
    </Panel>
  )
}

function CopyTo({ classes, cls, panel, onClose }) {
  const others = classes.filter((c) => c.id !== cls.id && (panel.module || c.modules.length))
  const [to, setTo] = useState(others[0]?.id ?? '')
  const target = others.find((c) => c.id === to)
  const [module, setModule] = useState('')
  const into = target?.modules.find((m) => m.id === module) ?? target?.modules[0]
  const what = (panel.item ?? panel.module).title
  const send = () => {
    updateClass(to, (c) => {
      if (panel.item) c.modules.find((m) => m.id === into.id).items.push(copyItem(panel.item))
      else {
        const topics = (panel.module.topics ?? []).map((t) => ({ ...t, id: uid(), was: t.id }))
        c.modules.push({ ...structuredClone(panel.module), id: uid(), requires: '', published: false, taught: false,
          items: panel.module.items.map((i) => ({ ...copyItem(i), topic: topics.find((t) => t.was === i.topic)?.id ?? '' })),
          topics: topics.map(({ id, title }) => ({ id, title })) })
      }
    })
    toast(`Copied “${what}” to ${classTitle(target)} as a draft.`)
    onClose()
  }
  return (
    <Panel title="Copy to another class" onClose={onClose}>
      {!others.length ? <p className={note}>You have no other class to copy to.</p> : (
        <div className="space-y-4">
          <p className={note}>“{what}” is copied as a draft. Changes to the copy do not affect this one.</p>
          <label className="block text-sm font-medium">Class<select value={to} onChange={(e) => setTo(e.target.value)} className={field}>{others.map((c) => <option key={c.id} value={c.id}>{classTitle(c)}</option>)}</select></label>
          {panel.item && <label className="block text-sm font-medium">Module<select value={into?.id ?? ''} onChange={(e) => setModule(e.target.value)} className={field}>{target?.modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>}
          <Button className="w-full" onClick={send}>Copy</Button>
        </div>
      )}
    </Panel>
  )
}
