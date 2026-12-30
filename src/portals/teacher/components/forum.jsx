import { classOption, classTitle } from '../lib/classes'
/* Discussion forum: questions, replies, pin, resolve. */
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Tabs } from '../../../components/portal/ui'
import { niceWhen, nowLocal } from '../lib/grades'
import { confirm } from '../services/notify'
import { uid, updateClass } from '../services/teacherApi'
import { faculty } from '../services/tenant'
import { Bar, Chip, Empty, FormDrawer, Search, field, link, note } from './kit'

export const unanswered = (p) => !p.resolved && !p.replies.some((r) => r.by === faculty.name)

export default function ForumBoard({ classes }) {
  const query = new URLSearchParams(window.location.search)
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(() => (query.get('new') ? { title: query.get('new'), classId: query.get('class') } : null))
  const all = classes.flatMap((c) => c.posts.filter((p) => p.type === 'discussion').map((p) => ({ ...p, cls: c })))
  const list = all
    .filter((p) => (tab === 'all' || (tab === 'unanswered' ? unanswered(p) : p.resolved)) && `${p.title} ${p.body} ${p.by}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.pinned - a.pinned || b.at.localeCompare(a.at))
  const change = (p, fn, text) => updateClass(p.cls.id, (c) => fn(c.posts.find((x) => x.id === p.id)), text)

  return (
    <>
      <Bar>
        <div className="mr-auto"><Tabs label="Show" value={tab} onChange={setTab} options={[['all', 'All'], ['unanswered', `Unanswered (${all.filter(unanswered).length})`], ['resolved', 'Resolved']]} /></div>
        <Search value={search} onChange={setSearch} label="Search discussions" />
        <Button disabled={!classes.length} onClick={() => setAdding({ classId: classes[0].id })}><Plus size={16} aria-hidden /> Start a topic</Button>
      </Bar>
      <ul className="space-y-3">
        {list.map((p) => (
          <li key={p.cls.id + p.id}><Card>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="font-semibold">{p.title}</h3>
              <span className="flex gap-1">{p.pinned && <Chip>Pinned</Chip>}{p.locked && <Chip tone="warn">Locked</Chip>}{p.resolved ? <Chip tone="good">Resolved</Chip> : unanswered(p) && <Chip tone="warn">Unanswered</Chip>}</span>
            </div>
            <p className={note}>{p.by}, {niceWhen(p.at)}{classes.length > 1 && `, ${classTitle(p.cls)}`}</p>
            <p className="mt-2 text-sm whitespace-pre-line">{p.body}</p>
            {p.replies.map((r) => (
              <div key={r.id} className="mt-2 flex justify-between gap-3 rounded-2xl bg-night/5 p-3 text-sm">
                <span><strong>{r.by}</strong>{r.at && <span className="text-night/45"> {niceWhen(r.at)}</span>}<br />{r.body}</span>
                <button type="button" className={link} onClick={() => change(p, (x) => { x.replies = x.replies.filter((y) => y.id !== r.id) }, 'Removed a reply')}>Remove</button>
              </div>
            ))}
            {!p.locked && <Reply onSend={(body) => change(p, (x) => { x.replies.push({ id: uid(), by: faculty.name, body, at: nowLocal() }) }, 'Reply posted')} />}
            <div className="mt-3 flex flex-wrap gap-4">
              <button type="button" className={link} onClick={() => change(p, (x) => { x.resolved = !x.resolved }, p.resolved ? 'Reopened a question' : 'Marked a question resolved')}>{p.resolved ? 'Reopen' : 'Mark resolved'}</button>
              <button type="button" className={link} onClick={() => change(p, (x) => { x.pinned = !x.pinned })}>{p.pinned ? 'Unpin' : 'Pin'}</button>
              <button type="button" className={link} onClick={() => change(p, (x) => { x.locked = !x.locked }, `${p.locked ? 'Unlocked' : 'Locked'} a topic`)}>{p.locked ? 'Unlock' : 'Lock'}</button>
              <button type="button" className={link} onClick={async () => await confirm(`Delete “${p.title}”?`) && updateClass(p.cls.id, (c) => { c.posts = c.posts.filter((x) => x.id !== p.id) }, `Deleted topic ${p.title}`)}>Delete</button>
            </div>
          </Card></li>
        ))}
      </ul>
      {!list.length && <Empty>{all.length ? 'Nothing matches.' : 'No discussions yet.'}</Empty>}
      {adding && <FormDrawer title="Start a topic" submit="Post" initial={adding} onClose={() => setAdding(null)}
        fields={[
          ...(classes.length > 1 ? [{ name: 'classId', label: 'Class', type: 'select', options: classes.map(classOption) }] : []),
          { name: 'title', label: 'Title', required: true }, { name: 'body', label: 'Message', type: 'textarea', required: true },
        ]}
        onSubmit={({ classId = classes[0].id, ...v }) => updateClass(classId, (c) => { c.posts.push({ ...v, id: uid(), type: 'discussion', by: faculty.name, at: nowLocal(), pinned: false, locked: false, resolved: false, replies: [] }) }, `Posted ${v.title}`)} />}
    </>
  )
}

function Reply({ onSend }) {
  const [text, setText] = useState('')
  return (
    <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onSend(text.trim()); setText('') } }}>
      <input aria-label="Reply" placeholder="Write a reply" value={text} onChange={(e) => setText(e.target.value)} className={`${field} !mt-0`} />
      <Button type="submit" variant="light" disabled={!text.trim()}>Reply</Button>
    </form>
  )
}
