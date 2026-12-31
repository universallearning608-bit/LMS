/* Questions for one class at a time. They are the same topics the teacher answers in the faculty forum. */
import { ArrowLeft, ChevronDown, MessagesSquare, Plus, Send } from 'lucide-react'
import { useState } from 'react'
import { Chip } from '../../teacher/components/kit'
import { classTitle } from '../../teacher/lib/classes'
import { niceWhen, nowLocal } from '../../teacher/lib/grades'
import { uid, updateClass, useData } from '../../teacher/services/teacherApi'
import { faculty } from '../../teacher/services/tenant'
import { Initials } from '../components/deco'
import { Button, ring, tones } from '../components/ui'
import { student } from '../data'
import { educatorOf } from '../services/learning'

const enrolled = (c) => c.status === 'published' && c.students.some((s) => s.status === 'active' && s.register.trim().toLowerCase() === student.register.toLowerCase())
const answered = (p) => p.by === faculty.name || p.replies.some((r) => r.by === faculty.name)
const open = (p) => !p.resolved && !answered(p)
const statusOf = (p) => (p.resolved ? ['Resolved', 'good'] : answered(p) ? ['Answered', 'good'] : ['Waiting', 'warn'])

/* the figures at the top, which double as the filters */
const FILTERS = [
  ['all', 'All discussions', () => true, 'bg-night'],
  ['waiting', 'Waiting for a reply', open, 'bg-rotation-2'],
  ['answered', 'Answered', (p) => !open(p), 'bg-mint'],
  ['mine', 'My questions', (p) => p.by === student.name, 'bg-rotation-3'],
]
const panel = 'overflow-hidden rounded-2xl border border-night/8 bg-white'
const empty = 'rounded-3xl border border-dashed border-night/15 bg-white/60 px-5 py-10 text-center text-sm text-night/55'
const input = `w-full rounded-lg border border-night/12 bg-white px-3.5 text-sm ${ring}`

export default function Discussions() {
  const list = useData().classes.filter(enrolled)
  const [id, setId] = useState(() => new URLSearchParams(window.location.search).get('class') ?? '')
  const [show, setShow] = useState('all')
  const [picked, setPicked] = useState('')
  const [reading, setReading] = useState(false) // on a phone, the list or the discussion, not both
  const [asking, setAsking] = useState(false)
  const cls = list.find((c) => c.id === id) ?? list[0]
  if (!cls) return <p className={empty}>You are not enrolled in a class yet.</p>

  const choose = (next) => { setId(next); setShow('all'); setPicked(''); setReading(false); setAsking(false); window.history.replaceState(null, '', `?class=${next}`) }
  const all = cls.posts.filter((p) => p.type === 'discussion')
  const topics = all.filter(FILTERS.find(([k]) => k === show)[2]).sort((a, b) => b.pinned - a.pinned || b.at.localeCompare(a.at))
  const current = topics.find((p) => p.id === picked) ?? topics[0]
  const waiting = all.filter(open).length
  const ask = (e) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const title = form.get('title').trim()
    const body = form.get('body').trim()
    if (!title || !body) return
    const postId = uid()
    updateClass(cls.id, (c) => { c.posts.push({ id: postId, type: 'discussion', title, body, by: student.name, at: nowLocal(), pinned: false, locked: false, resolved: false, replies: [] }) })
    setAsking(false)
    setShow('all')
    setPicked(postId)
    setReading(true)
  }
  const reply = (postId, body) => updateClass(cls.id, (c) => { c.posts.find((p) => p.id === postId)?.replies.push({ id: uid(), by: student.name, body, at: nowLocal() }) })

  return (
    <div className="space-y-4">
      <section aria-label="Your class discussions" className={`${panel} shadow-sm shadow-night/5`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">{!all.length ? 'No discussions yet' : waiting ? `${waiting} waiting for a reply` : 'Every question has a reply'}</h2>
            <p className="mt-0.5 text-sm text-night/55">Ask {educatorOf(cls).name} and your classmates about {cls.subject}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <select aria-label="Class" value={cls.id} onChange={(e) => choose(e.target.value)} className={`h-10 max-w-full appearance-none rounded-lg border border-night/12 bg-white pr-9 pl-3.5 text-sm font-medium hover:border-night/30 ${ring}`}>
                {list.map((c) => <option key={c.id} value={c.id}>{classTitle(c)}</option>)}
              </select>
              <ChevronDown size={15} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-night/45" />
            </label>
            <Button onClick={() => setAsking(true)}><Plus size={16} aria-hidden /> Ask a question</Button>
          </div>
        </div>

        <div role="group" aria-label="Show" className="mt-4 grid grid-cols-2 gap-px border-t border-night/8 bg-night/8 sm:grid-cols-4">
          {FILTERS.map(([k, name, test, color]) => (
            <button key={k} type="button" aria-pressed={show === k} onClick={() => { setShow(k); setReading(false) }} className={`group relative bg-white px-5 py-3 text-left transition-colors hover:bg-night/3 aria-pressed:bg-night/4 sm:px-6 ${ring} focus-visible:-outline-offset-2`}>
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-night opacity-0 group-aria-pressed:opacity-100" />
              <span className="block font-display text-2xl leading-none font-bold tabular-nums">{all.filter(test).length}</span>
              <span className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-night/55 group-aria-pressed:text-night"><span aria-hidden className={`size-2 rounded-full ${color}`} />{name}</span>
            </button>
          ))}
        </div>
      </section>

      {asking && (
        <section className={`${panel} p-5 sm:p-6`}>
          <form onSubmit={ask} className="space-y-3">
            <h2 className="font-display text-lg font-semibold">Ask about {cls.subject}</h2>
            <label className="block text-sm font-medium">Title<input name="title" required autoFocus className={`${input} mt-1.5 h-10 font-normal`} /></label>
            <label className="block text-sm font-medium">Your question<textarea name="body" required rows={4} className={`${input} mt-1.5 py-2.5 font-normal`} /></label>
            <p className="text-xs text-night/55">Your teacher and classmates can see this.</p>
            <div className="flex justify-end gap-2"><Button variant="light" onClick={() => setAsking(false)}>Cancel</Button><Button type="submit">Post question</Button></div>
          </form>
        </section>
      )}

      {!current ? <p className={empty}>{show === 'mine' ? 'You have not asked anything in this class yet.' : all.length ? 'No discussion matches.' : 'Ask the first question.'}</p> : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section aria-label="Discussions" className={`${panel} ${reading ? 'hidden lg:block' : ''}`}>
            <ul className="divide-y divide-night/6">
              {topics.map((p) => {
                const on = p.id === current.id
                const [label, tone] = statusOf(p)
                return (
                  <li key={p.id}>
                    <button type="button" aria-current={on ? 'true' : undefined} onClick={() => { setPicked(p.id); setReading(true) }} className={`relative flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-night/4 lg:aria-[current=true]:bg-mint/20 ${ring} focus-visible:-outline-offset-2`}>
                      {on && <span aria-hidden className="absolute inset-y-0 left-0 hidden w-0.75 bg-night lg:block" />}
                      <Initials name={p.by} className="size-9 shrink-0 text-xs" />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sm font-semibold">{p.title}</span>
                        <span className="block truncate text-xs text-night/55">{p.by === student.name ? 'You' : p.by} · {p.replies.length} {p.replies.length === 1 ? 'reply' : 'replies'}{p.pinned && ' · Pinned'}</span>
                      </span>
                      <Chip tone={tone}>{label}</Chip>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
          <Topic key={current.id} post={current} cls={cls} reading={reading} back={() => setReading(false)} onReply={(text) => reply(current.id, text)} />
        </div>
      )}
    </div>
  )
}

function Topic({ post, cls, reading, back, onReply }) {
  const [text, setText] = useState('')
  const [label, tone] = statusOf(post)
  const name = (by) => (by === student.name ? 'You' : by)
  return (
    <article aria-label="Selected discussion" className={`${panel} shadow-sm shadow-night/5 ${reading ? '' : 'hidden lg:block'}`}>
      <div className="flex items-center justify-between gap-3 border-b border-night/8 px-5 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" aria-label="Back to all discussions" onClick={back} className={`grid size-9 shrink-0 place-items-center rounded-lg border border-night/12 lg:hidden ${ring}`}><ArrowLeft size={16} aria-hidden /></button>
          <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-lg ${tones[cls.tone]}`}><MessagesSquare size={16} /></span>
          <p className="min-w-0 leading-tight"><span className="block truncate text-sm font-bold">{cls.subject}</span><span className="block truncate text-xs text-night/55">{cls.code} · discussion</span></p>
        </div>
        <span className="flex gap-1">{post.locked && <Chip tone="plain">Closed</Chip>}<Chip tone={tone}>{label}</Chip></span>
      </div>

      <div className="space-y-5 px-5 py-5 sm:px-6">
        <header>
          <h2 className="font-display text-2xl leading-tight font-bold tracking-tight">{post.title}</h2>
          <div className="mt-3 flex items-center gap-2.5">
            <Initials name={post.by} className="size-8 text-[11px]" />
            <p className="text-sm">Asked by <span className="font-semibold">{name(post.by)}</span> <span className="text-night/50">· {niceWhen(post.at)}</span></p>
          </div>
          <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-night/80">{post.body}</p>
        </header>

        <div className="border-t border-night/8 pt-4">
          <h3 className="mb-3 text-sm font-semibold">Replies ({post.replies.length})</h3>
          {!post.replies.length && <p className="text-sm text-night/55">No replies yet.</p>}
          <ul className="space-y-3">
            {post.replies.map((r) => (
              <li key={r.id} className={`flex gap-2.5 rounded-xl p-3 ${r.by === faculty.name ? 'bg-mint/20' : 'bg-night/4'}`}>
                <Initials name={r.by} className="size-8 shrink-0 text-[11px]" />
                <div className="min-w-0 text-sm">
                  <p><span className="font-semibold">{name(r.by)}</span>{r.by === faculty.name && ' (teacher)'}{r.at && <span className="text-xs text-night/50"> · {niceWhen(r.at)}</span>}</p>
                  <p className="mt-0.5 whitespace-pre-line text-night/80">{r.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {post.locked ? <p className="text-sm text-night/55">This discussion is closed to new replies.</p> : (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onReply(text.trim()); setText('') } }}>
            <input aria-label="Reply" placeholder="Write a reply" value={text} onChange={(e) => setText(e.target.value)} className={`${input} h-10`} />
            <Button type="submit" disabled={!text.trim()}><Send size={15} aria-hidden /> Reply</Button>
          </form>
        )}
      </div>
    </article>
  )
}
