/* One-to-one chats with the students of your classes. Class-wide notices belong in Announcements. */
import { Info, MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import Chat, { Inbox, frame } from '../../../messaging/Chat'
import { conversation, newMessage, presence } from '../../../messaging/model'
import { ring } from '../../../components/portal/ui'
import StudentProfile from '../components/management/StudentProfile'
import { InfoPanel } from '../components/studentInfo'
import { active } from '../lib/grades'
import { update, useData } from '../services/teacherApi'

export default function Messages() {
  const { classes, threads } = useData()
  /* one person per roll number, however many of your classes they are in */
  const people = new Map()
  for (const cls of classes.filter((c) => c.status !== 'archived')) for (const record of active(cls)) {
    const key = record.register.trim().toLowerCase()
    if (!people.has(key)) people.set(key, { key, student: record, ids: [], enrolled: [] })
    people.get(key).ids.push(record.id)
    people.get(key).enrolled.push({ cls, record })
  }
  const [selected, setSelected] = useState(() => {
    const to = new URLSearchParams(window.location.search).get('to')
    return [...people.values()].find((p) => p.ids.includes(to))?.key ?? ''
  })
  const [drafts, setDrafts] = useState({})
  const [info, setInfo] = useState(false)
  const [profile, setProfile] = useState(false)

  const items = [...people.values()].map((p) => {
    const list = conversation(threads, p.ids)
    const last = list.at(-1)
    return {
      key: p.key, name: p.student.name, search: p.student.register, online: presence(p.student.register).online, hint: `${p.student.register}, ${p.enrolled[0].cls.subject}`,
      last: last && { ...last, mine: last.from === 'me' }, unread: list.filter((m) => m.from !== 'me' && !m.read).length,
    }
  })
  const person = people.get(selected)
  const messages = person ? conversation(threads, person.ids).map((m) => ({ ...m, mine: m.from === 'me', unread: m.from !== 'me' && !m.read })) : []
  const unread = messages.filter((m) => m.unread).length

  useEffect(() => {
    if (unread) update((s) => { for (const id of person.ids) for (const m of s.threads[id] ?? []) if (m.from !== 'me') m.read = true })
  }, [selected, unread]) // eslint-disable-line react-hooks/exhaustive-deps

  const send = (text, files) => update((s) => { (s.threads[person.ids[0]] ??= []).push(newMessage('me', text, files)) })

  return (
    <div className={frame}>
      <Inbox items={items} selected={selected} onSelect={(key) => { setSelected(key); setInfo(false) }} searchLabel="Search name or roll number" className={person ? 'hidden' : 'flex'} />
      <section aria-label={person ? `Chat with ${person.student.name}` : 'Chat'} className={`min-h-0 flex-col lg:flex ${person ? 'flex' : 'hidden'}`}>
        {person ? (
          <Chat key={selected} name={person.student.name} subtitle={person.student.register} online={presence(person.student.register)} messages={messages} onSend={send} onBack={() => setSelected('')}
            draft={drafts[selected] ?? ''} onDraft={(v) => setDrafts((d) => ({ ...d, [selected]: v }))}
            actions={<button type="button" onClick={() => setInfo(!info)} aria-expanded={info} aria-label="Student information" title="Student information" className={`grid size-10 shrink-0 place-items-center rounded-full hover:bg-night/6 aria-expanded:bg-night aria-expanded:text-ink ${ring}`}><Info size={18} aria-hidden /></button>}
            panel={info && <InfoPanel person={person} onProfile={() => setProfile(true)} />} />
        ) : (
          <div className="m-auto max-w-xs p-6 text-center text-night/55">
            <MessageCircle size={32} strokeWidth={1.5} aria-hidden className="mx-auto" />
            <p className="mt-2 text-sm">{people.size ? 'Choose a student to read or start a conversation.' : 'Add students to a class to message them.'}</p>
          </div>
        )}
      </section>
      {profile && person && <StudentProfile register={person.student.register} onClose={() => setProfile(false)} />}
    </div>
  )
}
