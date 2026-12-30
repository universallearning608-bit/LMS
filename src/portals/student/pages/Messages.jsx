import { MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import Chat, { Inbox, frame } from '../../../messaging/Chat'
import { newMessage, presence } from '../../../messaging/model'
import { update } from '../../teacher/services/teacherApi'
import { useMyMessages } from '../components/myMessages'

/* the made-up presence of the two teachers */
const online = { iyer: { online: true, text: 'Online' }, nair: presence('nair') }

export default function Messages() {
  const { list } = useMyMessages()
  const [selected, setSelected] = useState(() => new URLSearchParams(window.location.search).get('to') ?? '')
  const [drafts, setDrafts] = useState({})
  const thread = list.find((t) => t.key === selected)

  useEffect(() => {
    if (thread?.unread) update((s) => { for (const id of thread.ids) for (const m of s.threads[id] ?? []) if (m.from === 'me') m.seen = true })
  }, [selected, thread?.unread]) // eslint-disable-line react-hooks/exhaustive-deps

  const send = (text, files) => update((s) => { (s.threads[thread.ids[0]] ??= []).push(newMessage('them', text, files)) })
  const items = list.map((t) => ({ key: t.key, name: t.name, search: t.about, hint: t.about, online: online[t.key].online, last: t.last, unread: t.unread }))

  return (
    <div className={frame}>
      <Inbox items={items} selected={selected} onSelect={setSelected} searchLabel="Search teacher or subject" className={thread ? 'hidden' : 'flex'} />
      <section aria-label={thread ? `Chat with ${thread.name}` : 'Chat'} className={`min-h-0 flex-col lg:flex ${thread ? 'flex' : 'hidden'}`}>
        {thread ? (
          <Chat key={selected} name={thread.name} subtitle={thread.about} online={online[selected]} messages={thread.messages} onSend={send} onBack={() => setSelected('')}
            draft={drafts[selected] ?? ''} onDraft={(v) => setDrafts((d) => ({ ...d, [selected]: v }))} />
        ) : (
          <div className="m-auto max-w-xs p-6 text-center text-night/55">
            <MessageCircle size={32} strokeWidth={1.5} aria-hidden className="mx-auto" />
            <p className="mt-2 text-sm">Choose a teacher to read or start a conversation.</p>
          </div>
        )}
      </section>
    </div>
  )
}
